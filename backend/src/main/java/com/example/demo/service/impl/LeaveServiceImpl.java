package com.example.demo.service.impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.LeaveApplicationRequest;
import com.example.demo.dto.LeaveResponseDto;
import com.example.demo.exception.InvalidAttendanceOperationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.AttendanceRecord;
import com.example.demo.model.AttendanceStatus;
import com.example.demo.model.Employee;
import com.example.demo.model.LeaveRequest;
import com.example.demo.model.LeaveStatus;
import com.example.demo.model.NotificationType;
import com.example.demo.model.Role;
import com.example.demo.model.User;
import com.example.demo.repository.AttendanceRecordRepository;
import com.example.demo.repository.EmployeeRepository;
import com.example.demo.repository.LeaveRequestRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.AuditLogService;
import com.example.demo.service.LeaveService;
import com.example.demo.service.NotificationService;

@Service
public class LeaveServiceImpl implements LeaveService {

    private final LeaveRequestRepository leaveRepo;
    private final EmployeeRepository employeeRepo;
    private final UserRepository userRepo;
    private final AttendanceRecordRepository attendanceRecordRepo;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    public LeaveServiceImpl(LeaveRequestRepository leaveRepo,
                            EmployeeRepository employeeRepo,
                            UserRepository userRepo,
                            AttendanceRecordRepository attendanceRecordRepo,
                            NotificationService notificationService,
                            AuditLogService auditLogService) {
        this.leaveRepo = leaveRepo;
        this.employeeRepo = employeeRepo;
        this.userRepo = userRepo;
        this.attendanceRecordRepo = attendanceRecordRepo;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    private Employee getEmployeeByPrincipal(String username) {
        return employeeRepo.findByUserUsername(username)
                .or(() -> employeeRepo.findOptionalByEmpCode(username))
                .orElseThrow(() -> new ResourceNotFoundException("Employee profile not found for user: " + username));
    }

    @Override
    @Transactional
    public LeaveResponseDto applyLeave(String username, LeaveApplicationRequest request) {
        Employee employee = getEmployeeByPrincipal(username);

        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new InvalidAttendanceOperationException("Leave end date cannot be before start date");
        }

        // Check for overlapping leaves
        List<LeaveRequest> overlapping = leaveRepo.findOverlappingLeaves(
                employee.getId(), request.getStartDate(), request.getEndDate());
        if (!overlapping.isEmpty()) {
            throw new InvalidAttendanceOperationException("You already have an active or pending leave application for this date range");
        }

        LeaveRequest leave = new LeaveRequest();
        leave.setEmployee(employee);
        leave.setLeaveType(request.getLeaveType());
        leave.setStartDate(request.getStartDate());
        leave.setEndDate(request.getEndDate());
        leave.setReason(request.getReason());
        leave.setStatus(LeaveStatus.PENDING);
        leave.setAppliedAt(LocalDateTime.now());

        LeaveRequest saved = leaveRepo.save(leave);

        // Notify appropriate authority
        Role applicantRole = (employee.getUser() != null) ? employee.getUser().getRole() : Role.ROLE_EMPLOYEE;
        if (applicantRole == Role.ROLE_HR) {
            notificationService.broadcastToRole(
                    Role.ROLE_ADMIN,
                    "HR Leave Request",
                    String.format("HR Officer %s applied for %s leave from %s to %s.",
                            employee.getName(), leave.getLeaveType(), leave.getStartDate(), leave.getEndDate()),
                    NotificationType.INFO
            );
        } else {
            notificationService.broadcastToRole(
                    Role.ROLE_HR,
                    "New Leave Request",
                    String.format("Employee %s (%s) applied for %s leave from %s to %s.",
                            employee.getName(), employee.getEmpCode(), leave.getLeaveType(), leave.getStartDate(), leave.getEndDate()),
                    NotificationType.INFO
            );
        }

        // Audit Log
        auditLogService.logAction(username, "APPLY_LEAVE", "LeaveRequest", saved.getId().toString(),
                "Leave applied: " + request.getLeaveType() + " from " + request.getStartDate() + " to " + request.getEndDate(), null);

        return LeaveResponseDto.fromEntity(saved);
    }

    @Override
    public Page<LeaveResponseDto> getMyLeaves(String username, Pageable pageable) {
        Employee employee = getEmployeeByPrincipal(username);
        return leaveRepo.findByEmployeeIdOrderByAppliedAtDesc(employee.getId(), pageable)
                .map(LeaveResponseDto::fromEntity);
    }

    @Override
    public Page<LeaveResponseDto> getPendingLeaves(Pageable pageable) {
        return getPendingLeaves(null, pageable);
    }

    @Override
    public Page<LeaveResponseDto> getPendingLeaves(String reviewerUsername, Pageable pageable) {
        if (reviewerUsername == null) {
            return leaveRepo.findByStatusOrderByAppliedAtDesc(LeaveStatus.PENDING, pageable)
                    .map(LeaveResponseDto::fromEntity);
        }

        User reviewer = userRepo.findByUsername(reviewerUsername).orElse(null);
        if (reviewer != null && reviewer.getRole() == Role.ROLE_ADMIN) {
            // Admin only sees HR leave requests
            return leaveRepo.findHrLeaves(LeaveStatus.PENDING, pageable)
                    .map(LeaveResponseDto::fromEntity);
        }

        // HR reviewer sees Employee leave requests and excludes their own request
        Long excludeEmpId = null;
        if (reviewer != null) {
            excludeEmpId = employeeRepo.findByUserUsername(reviewer.getUsername())
                    .map(Employee::getId)
                    .orElse(null);
        }
        return leaveRepo.findEmployeeLeavesForHr(excludeEmpId, LeaveStatus.PENDING, pageable)
                .map(LeaveResponseDto::fromEntity);
    }

    @Override
    public Page<LeaveResponseDto> getAllLeaves(Pageable pageable) {
        return getAllLeaves(null, pageable);
    }

    @Override
    public Page<LeaveResponseDto> getAllLeaves(String reviewerUsername, Pageable pageable) {
        if (reviewerUsername == null) {
            return leaveRepo.findAll(pageable)
                    .map(LeaveResponseDto::fromEntity);
        }

        User reviewer = userRepo.findByUsername(reviewerUsername).orElse(null);
        if (reviewer != null && reviewer.getRole() == Role.ROLE_ADMIN) {
            return leaveRepo.findHrLeaves(null, pageable)
                    .map(LeaveResponseDto::fromEntity);
        }

        Long excludeEmpId = null;
        if (reviewer != null) {
            excludeEmpId = employeeRepo.findByUserUsername(reviewer.getUsername())
                    .map(Employee::getId)
                    .orElse(null);
        }
        return leaveRepo.findEmployeeLeavesForHr(excludeEmpId, null, pageable)
                .map(LeaveResponseDto::fromEntity);
    }

    @Override
    @Transactional
    public LeaveResponseDto approveLeave(Long leaveId, String approvedBy) {
        LeaveRequest leave = leaveRepo.findById(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + leaveId));

        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new InvalidAttendanceOperationException("Only PENDING leave requests can be approved");
        }

        Employee emp = leave.getEmployee();
        User applicantUser = (emp != null) ? emp.getUser() : null;
        if (applicantUser == null && emp != null) {
            applicantUser = userRepo.findByUsername(emp.getName())
                    .or(() -> userRepo.findByEmail(emp.getEmail()))
                    .orElse(null);
        }

        if (applicantUser != null && applicantUser.getUsername().equalsIgnoreCase(approvedBy)) {
            throw new InvalidAttendanceOperationException("You cannot approve your own leave request");
        }

        User approver = userRepo.findByUsername(approvedBy).orElse(null);
        Role applicantRole = (applicantUser != null && applicantUser.getRole() != null) ? applicantUser.getRole() : Role.ROLE_EMPLOYEE;
        if (applicantRole == Role.ROLE_HR && (approver != null && approver.getRole() != Role.ROLE_ADMIN)) {
            throw new InvalidAttendanceOperationException("Only Administrators can review and approve HR leave applications");
        }
        if (applicantRole == Role.ROLE_EMPLOYEE && approver != null && approver.getRole() == Role.ROLE_ADMIN) {
            throw new InvalidAttendanceOperationException("Regular employee leave requests must be reviewed and approved by HR");
        }

        leave.setStatus(LeaveStatus.APPROVED);
        leave.setApprovedBy(approvedBy);
        leave.setApprovedAt(LocalDateTime.now());
        LeaveRequest saved = leaveRepo.save(leave);

        // Notify employee
        if (applicantUser != null) {
            String msg = String.format("Your %s leave request from %s to %s has been APPROVED by %s.",
                    leave.getLeaveType(), leave.getStartDate(), leave.getEndDate(), approvedBy);
            notificationService.sendNotification(applicantUser, "Leave Approved", msg, NotificationType.SUCCESS);
        }

        // For all dates in the approved leave range, update or create AttendanceRecord as ON_LEAVE
        if (emp != null) {
            LocalDate curr = leave.getStartDate();
            while (!curr.isAfter(leave.getEndDate())) {
                final LocalDate dateToRecord = curr;
                AttendanceRecord record = attendanceRecordRepo.findByEmployeeCodeAndDate(emp.getEmpCode(), dateToRecord)
                        .orElseGet(() -> {
                            AttendanceRecord r = new AttendanceRecord();
                            r.setEmployee(emp);
                            r.setEmployeeCode(emp.getEmpCode());
                            r.setDate(dateToRecord);
                            r.setShiftName(emp.getAssignedShift() != null ? emp.getAssignedShift().getShiftName() : "General Shift");
                            return r;
                        });
                record.setStatus("ON_LEAVE");
                attendanceRecordRepo.save(record);
                curr = curr.plusDays(1);
            }
        }

        // Audit Log
        auditLogService.logAction(approvedBy, "APPROVE_LEAVE", "LeaveRequest", leaveId.toString(),
                "Approved leave request for " + (emp != null ? emp.getEmpCode() : "N/A"), null);

        return LeaveResponseDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public LeaveResponseDto rejectLeave(Long leaveId, String approvedBy, String rejectionReason) {
        LeaveRequest leave = leaveRepo.findById(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + leaveId));

        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new InvalidAttendanceOperationException("Only PENDING leave requests can be rejected");
        }

        Employee emp = leave.getEmployee();
        User applicantUser = (emp != null) ? emp.getUser() : null;
        if (applicantUser == null && emp != null) {
            applicantUser = userRepo.findByUsername(emp.getName())
                    .or(() -> userRepo.findByEmail(emp.getEmail()))
                    .orElse(null);
        }

        if (applicantUser != null && applicantUser.getUsername().equalsIgnoreCase(approvedBy)) {
            throw new InvalidAttendanceOperationException("You cannot reject your own leave request");
        }

        User approver = userRepo.findByUsername(approvedBy).orElse(null);
        Role applicantRole = (applicantUser != null && applicantUser.getRole() != null) ? applicantUser.getRole() : Role.ROLE_EMPLOYEE;
        if (applicantRole == Role.ROLE_HR && (approver != null && approver.getRole() != Role.ROLE_ADMIN)) {
            throw new InvalidAttendanceOperationException("Only Administrators can review and reject HR leave applications");
        }
        if (applicantRole == Role.ROLE_EMPLOYEE && approver != null && approver.getRole() == Role.ROLE_ADMIN) {
            throw new InvalidAttendanceOperationException("Regular employee leave requests must be reviewed and rejected by HR");
        }

        leave.setStatus(LeaveStatus.REJECTED);
        leave.setApprovedBy(approvedBy);
        leave.setApprovedAt(LocalDateTime.now());
        leave.setRejectionReason(rejectionReason != null ? rejectionReason : "Application rejected by reviewer");
        LeaveRequest saved = leaveRepo.save(leave);

        // Notify employee
        if (applicantUser != null) {
            String msg = String.format("Your %s leave request from %s to %s was REJECTED by %s. Reason: %s",
                    leave.getLeaveType(), leave.getStartDate(), leave.getEndDate(), approvedBy, leave.getRejectionReason());
            notificationService.sendNotification(applicantUser, "Leave Rejected", msg, NotificationType.WARNING);
        }

        // Audit Log
        auditLogService.logAction(approvedBy, "REJECT_LEAVE", "LeaveRequest", leaveId.toString(),
                "Rejected leave request for " + (emp != null ? emp.getEmpCode() : "N/A") + ". Reason: " + rejectionReason, null);

        return LeaveResponseDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public void cancelLeave(Long leaveId, String username) {
        Employee emp = getEmployeeByPrincipal(username);
        LeaveRequest leave = leaveRepo.findById(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + leaveId));

        if (!leave.getEmployee().getId().equals(emp.getId())) {
            throw new InvalidAttendanceOperationException("You can only cancel your own leave requests");
        }
        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new InvalidAttendanceOperationException("Only PENDING leave requests can be cancelled");
        }

        leave.setStatus(LeaveStatus.CANCELLED);
        leaveRepo.save(leave);
    }

    @Override
    public boolean isEmployeeOnApprovedLeave(String empCode, LocalDate date) {
        List<LeaveRequest> leaves = leaveRepo.findApprovedLeaveByEmpCodeAndDate(empCode, date);
        return !leaves.isEmpty();
    }
}
