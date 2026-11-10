package com.example.demo.service.impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.ProfileChangeResponseDto;
import com.example.demo.dto.ProfileChangeSubmitRequest;
import com.example.demo.exception.InvalidAttendanceOperationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.ChangeRequestStatus;
import com.example.demo.model.Department;
import com.example.demo.model.Employee;
import com.example.demo.model.NotificationType;
import com.example.demo.model.ProfileChangeRequest;
import com.example.demo.model.Role;
import com.example.demo.model.Shift;
import com.example.demo.model.User;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.EmployeeRepository;
import com.example.demo.repository.ProfileChangeRequestRepository;
import com.example.demo.repository.ShiftRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.AuditLogService;
import com.example.demo.service.NotificationService;
import com.example.demo.service.ProfileChangeRequestService;

@Service
public class ProfileChangeRequestServiceImpl implements ProfileChangeRequestService {

    private final ProfileChangeRequestRepository requestRepository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final ShiftRepository shiftRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    public ProfileChangeRequestServiceImpl(
            ProfileChangeRequestRepository requestRepository,
            EmployeeRepository employeeRepository,
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            ShiftRepository shiftRepository,
            NotificationService notificationService,
            AuditLogService auditLogService) {
        this.requestRepository = requestRepository;
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.shiftRepository = shiftRepository;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    private Employee getEmployee(String username) {
        return employeeRepository.findByUserUsername(username)
                .or(() -> employeeRepository.findOptionalByEmpCode(username))
                .orElseThrow(() -> new ResourceNotFoundException("Employee profile not found for user: " + username));
    }

    @Override
    @Transactional
    public ProfileChangeResponseDto submitRequest(String username, ProfileChangeSubmitRequest request) {
        Employee emp = getEmployee(username);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        // Determine target reviewer role
        Role targetRole = (user.getRole() == Role.ROLE_HR) ? Role.ROLE_ADMIN : Role.ROLE_HR;

        ProfileChangeRequest pcr = new ProfileChangeRequest();
        pcr.setEmployee(emp);
        pcr.setRequestedBy(username);
        pcr.setTargetRole(targetRole);
        pcr.setFieldName(request.getFieldName().trim());
        pcr.setCurrentValue(request.getCurrentValue());
        pcr.setRequestedValue(request.getRequestedValue().trim());
        pcr.setReason(request.getReason().trim());
        pcr.setStatus(ChangeRequestStatus.PENDING);
        pcr.setCreatedAt(LocalDateTime.now());

        ProfileChangeRequest saved = requestRepository.save(pcr);

        // Notify appropriate reviewers
        List<User> reviewers = userRepository.findByRole(targetRole);
        String reviewerMsg = String.format("New profile change request submitted by %s for field: %s",
                emp.getName(), saved.getFieldName());
        for (User reviewer : reviewers) {
            notificationService.sendNotification(reviewer, "Profile Change Request", reviewerMsg, NotificationType.INFO);
        }

        auditLogService.logAction(username, "SUBMIT_PROFILE_CHANGE", "ProfileChangeRequest",
                saved.getId().toString(), "Requested change for " + saved.getFieldName() + ": " + saved.getRequestedValue(), null);

        return ProfileChangeResponseDto.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProfileChangeResponseDto> getMyRequests(String username) {
        return requestRepository.findByRequestedByOrderByCreatedAtDesc(username)
                .stream()
                .map(ProfileChangeResponseDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProfileChangeResponseDto> getReviewRequests(String reviewerUsername, String roleName) {
        boolean isAdmin = roleName.contains("ADMIN");
        Role targetRole = isAdmin ? Role.ROLE_ADMIN : Role.ROLE_HR;

        // Admins can see HR requests (and all requests); HR can see employee requests
        List<ProfileChangeRequest> list;
        if (isAdmin) {
            list = requestRepository.findAllByOrderByCreatedAtDesc();
        } else {
            list = requestRepository.findByTargetRoleOrderByCreatedAtDesc(Role.ROLE_HR);
        }

        return list.stream()
                .map(ProfileChangeResponseDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ProfileChangeResponseDto approveRequest(Long id, String reviewerUsername, String roleName) {
        ProfileChangeRequest pcr = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Profile change request not found with id: " + id));

        if (pcr.getStatus() != ChangeRequestStatus.PENDING) {
            throw new InvalidAttendanceOperationException("Only PENDING profile change requests can be approved");
        }

        if (pcr.getRequestedBy().equalsIgnoreCase(reviewerUsername)) {
            throw new InvalidAttendanceOperationException("You cannot approve your own profile change request");
        }

        boolean isAdmin = roleName.contains("ADMIN");
        if (pcr.getTargetRole() == Role.ROLE_ADMIN && !isAdmin) {
            throw new InvalidAttendanceOperationException("Only Administrators can approve HR profile change requests");
        }

        // Apply changes directly to the actual Employee record
        Employee emp = pcr.getEmployee();
        String field = pcr.getFieldName().toLowerCase().replace(" ", "").replace("_", "");
        String val = pcr.getRequestedValue();

        if (field.contains("dept") || field.contains("department")) {
            Department dept = departmentRepository.findByDepartmentNameIgnoreCase(val).orElse(null);
            if (dept != null) {
                emp.setDepartmentRef(dept);
                emp.setDepartment(dept.getDepartmentName());
            } else {
                emp.setDepartment(val);
            }
        } else if (field.contains("desig") || field.contains("title") || field.contains("role")) {
            emp.setDesignation(val);
        } else if (field.contains("phone") || field.contains("mobile") || field.contains("contact")) {
            emp.setPhone(val);
        } else if (field.contains("address")) {
            emp.setAddress(val);
        } else if (field.contains("firstname")) {
            emp.setFirstName(val);
            emp.setName((val + " " + (emp.getLastName() != null ? emp.getLastName() : "")).trim());
        } else if (field.contains("lastname")) {
            emp.setLastName(val);
            emp.setName(((emp.getFirstName() != null ? emp.getFirstName() : "") + " " + val).trim());
        } else if (field.contains("name")) {
            emp.setName(val);
        } else if (field.contains("gender")) {
            emp.setGender(val);
        } else if (field.contains("shift")) {
            Shift shift = shiftRepository.findByShiftName(val).orElse(null);
            if (shift != null) {
                emp.setAssignedShift(shift);
            }
        } else if (field.contains("dob") || field.contains("birth")) {
            try {
                emp.setDateOfBirth(LocalDate.parse(val));
            } catch (Exception ignored) {}
        } else if (field.contains("join")) {
            try {
                emp.setJoiningDate(LocalDate.parse(val));
            } catch (Exception ignored) {}
        }

        employeeRepository.saveAndFlush(emp);

        pcr.setStatus(ChangeRequestStatus.APPROVED);
        pcr.setReviewer(reviewerUsername);
        pcr.setReviewedAt(LocalDateTime.now());
        ProfileChangeRequest saved = requestRepository.save(pcr);

        // Notify user of approval
        if (emp.getUser() != null) {
            String msg = String.format("Your profile change request for '%s' has been APPROVED by %s. Your profile has been updated.",
                    pcr.getFieldName(), reviewerUsername);
            notificationService.sendNotification(emp.getUser(), "Profile Change Approved", msg, NotificationType.SUCCESS);
        }

        auditLogService.logAction(reviewerUsername, "APPROVE_PROFILE_CHANGE", "ProfileChangeRequest",
                id.toString(), "Approved profile change for " + emp.getEmpCode() + " (" + pcr.getFieldName() + ")", null);

        return ProfileChangeResponseDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public ProfileChangeResponseDto rejectRequest(Long id, String reviewerUsername, String roleName, String rejectionReason) {
        ProfileChangeRequest pcr = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Profile change request not found with id: " + id));

        if (pcr.getStatus() != ChangeRequestStatus.PENDING) {
            throw new InvalidAttendanceOperationException("Only PENDING profile change requests can be rejected");
        }

        if (pcr.getRequestedBy().equalsIgnoreCase(reviewerUsername)) {
            throw new InvalidAttendanceOperationException("You cannot reject your own profile change request");
        }

        boolean isAdmin = roleName.contains("ADMIN");
        if (pcr.getTargetRole() == Role.ROLE_ADMIN && !isAdmin) {
            throw new InvalidAttendanceOperationException("Only Administrators can review HR profile change requests");
        }

        pcr.setStatus(ChangeRequestStatus.REJECTED);
        pcr.setReviewer(reviewerUsername);
        pcr.setReviewedAt(LocalDateTime.now());
        pcr.setRejectionReason(rejectionReason != null && !rejectionReason.isBlank()
                ? rejectionReason.trim()
                : "Profile change request rejected by reviewer.");
        ProfileChangeRequest saved = requestRepository.save(pcr);

        // Notify user of rejection
        Employee emp = pcr.getEmployee();
        if (emp != null && emp.getUser() != null) {
            String msg = String.format("Your profile change request for '%s' was REJECTED. Reason: %s",
                    pcr.getFieldName(), pcr.getRejectionReason());
            notificationService.sendNotification(emp.getUser(), "Profile Change Rejected", msg, NotificationType.WARNING);
        }

        auditLogService.logAction(reviewerUsername, "REJECT_PROFILE_CHANGE", "ProfileChangeRequest",
                id.toString(), "Rejected profile change for " + (emp != null ? emp.getEmpCode() : "N/A") + ". Reason: " + rejectionReason, null);

        return ProfileChangeResponseDto.fromEntity(saved);
    }
}
