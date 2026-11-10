package com.example.demo.service.impl;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.UserCreateRequest;
import com.example.demo.dto.UserResponseDto;
import com.example.demo.dto.UserUpdateRequest;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.exception.InvalidAttendanceOperationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.Department;
import com.example.demo.model.Employee;
import com.example.demo.model.EmployeeStatus;
import com.example.demo.model.Role;
import com.example.demo.model.Shift;
import com.example.demo.model.ThemePreference;
import com.example.demo.model.User;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.EmployeeRepository;
import com.example.demo.repository.ShiftRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.AuditLogService;
import com.example.demo.service.UserService;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final ShiftRepository shiftRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserServiceImpl(UserRepository userRepository,
                           EmployeeRepository employeeRepository,
                           DepartmentRepository departmentRepository,
                           ShiftRepository shiftRepository,
                           PasswordEncoder passwordEncoder,
                           AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.shiftRepository = shiftRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    private String generateEmpCode(Role role) {
        String prefix = role == Role.ROLE_ADMIN ? "ADM" : "HR";
        long count = employeeRepository.count() + 1;
        String code = String.format("%s%03d", prefix, count);
        int offset = 1;
        while (employeeRepository.existsByEmpCode(code)) {
            code = String.format("%s%03d", prefix, count + offset);
            offset++;
        }
        return code;
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponseDto> getUsersByRole(Role role) {
        return userRepository.findByRole(role)
                .stream()
                .sorted(Comparator.comparing(User::getId))
                .map(user -> {
                    Employee emp = employeeRepository.findByUserUsername(user.getUsername()).orElse(null);
                    return UserResponseDto.fromEntityWithEmployee(user, emp);
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public UserResponseDto createUser(Role role, UserCreateRequest request, String actorUsername) {
        String trimmedUsername = request.getUsername().trim();
        String trimmedEmail = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByUsername(trimmedUsername)) {
            throw new DuplicateResourceException("Username is already taken: " + trimmedUsername);
        }

        if (userRepository.existsByEmail(trimmedEmail)) {
            throw new DuplicateResourceException("Email is already registered: " + trimmedEmail);
        }

        // Determine employee code
        String empCode = request.getEmpCode() != null && !request.getEmpCode().isBlank()
                ? request.getEmpCode().trim().toUpperCase()
                : generateEmpCode(role);

        if (employeeRepository.existsByEmpCode(empCode)) {
            throw new DuplicateResourceException("Employee code already exists: " + empCode);
        }

        // 1. Create and persist User record
        User user = new User(
                trimmedUsername,
                passwordEncoder.encode(request.getPassword()),
                trimmedEmail,
                role
        );
        user.setActive(true);
        user.setThemePreference(ThemePreference.DARK);
        User savedUser = userRepository.saveAndFlush(user);

        // 2. Create and persist corresponding linked Employee record
        Employee emp = new Employee();
        emp.setUser(savedUser);
        emp.setEmpCode(empCode);
        emp.setEmail(trimmedEmail);
        emp.setPhone(request.getPhone());
        emp.setFirstName(request.getFirstName() != null ? request.getFirstName().trim() : trimmedUsername);
        emp.setLastName(request.getLastName() != null ? request.getLastName().trim() : "");

        String fullName;
        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            fullName = (request.getFirstName().trim() + " " + (request.getLastName() != null ? request.getLastName().trim() : "")).trim();
        } else {
            fullName = trimmedUsername;
        }
        emp.setName(fullName);

        // Department
        if (request.getDepartmentId() != null) {
            Department dept = departmentRepository.findById(request.getDepartmentId()).orElse(null);
            if (dept != null) {
                emp.setDepartmentRef(dept);
                emp.setDepartment(dept.getDepartmentName());
            }
        }
        if (emp.getDepartment() == null || emp.getDepartment().isBlank()) {
            emp.setDepartment(request.getDepartment() != null && !request.getDepartment().isBlank()
                    ? request.getDepartment().trim()
                    : (role == Role.ROLE_ADMIN ? "IT & Administration" : "Human Resources"));
        }

        // Designation
        emp.setDesignation(request.getDesignation() != null && !request.getDesignation().isBlank()
                ? request.getDesignation().trim()
                : (role == Role.ROLE_ADMIN ? "System Administrator" : "HR Manager"));

        // Shift
        if (request.getShiftId() != null) {
            Shift shift = shiftRepository.findById(request.getShiftId()).orElse(null);
            if (shift != null) {
                emp.setAssignedShift(shift);
            }
        } else {
            // Assign first active shift if available
            shiftRepository.findFirstByActiveTrue().ifPresent(emp::setAssignedShift);
        }

        emp.setJoiningDate(request.getJoiningDate() != null ? request.getJoiningDate() : LocalDate.now());
        emp.setDateOfBirth(request.getDateOfBirth());
        emp.setGender(request.getGender() != null ? request.getGender() : "Not Specified");
        emp.setAddress(request.getAddress());
        emp.setStatus(EmployeeStatus.ACTIVE);

        Employee savedEmp = employeeRepository.saveAndFlush(emp);

        auditLogService.logAction(
                actorUsername,
                "CREATE_" + role.name(),
                "USER",
                savedUser.getId().toString(),
                "Created new " + role.name() + " account: " + savedUser.getUsername() + " (Employee: " + savedEmp.getEmpCode() + ")",
                null
        );

        return UserResponseDto.fromEntityWithEmployee(savedUser, savedEmp);
    }

    @Override
    @Transactional
    public UserResponseDto updateUser(Long id, Role role, UserUpdateRequest request, String actorUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (user.getRole() != role) {
            throw new ResourceNotFoundException("User with id " + id + " does not belong to role " + role.name());
        }

        String oldUsername = user.getUsername();

        if (request.getUsername() != null && !request.getUsername().isBlank()) {
            String newUsername = request.getUsername().trim();
            if (!newUsername.equalsIgnoreCase(user.getUsername()) && userRepository.existsByUsername(newUsername)) {
                throw new DuplicateResourceException("Username is already taken: " + newUsername);
            }
            user.setUsername(newUsername);
        }

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String newEmail = request.getEmail().trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(newEmail)) {
                throw new DuplicateResourceException("Email is already registered: " + newEmail);
            }
            user.setEmail(newEmail);
        }

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        User updatedUser = userRepository.saveAndFlush(user);

        // Also update corresponding linked Employee profile
        Employee emp = employeeRepository.findByUserUsername(updatedUser.getUsername())
                .or(() -> employeeRepository.findByUserUsername(oldUsername))
                .orElse(null);

        if (emp != null) {
            emp.setUser(updatedUser);
            emp.setEmail(updatedUser.getEmail());

            if (request.getPhone() != null) emp.setPhone(request.getPhone());
            if (request.getFirstName() != null) emp.setFirstName(request.getFirstName());
            if (request.getLastName() != null) emp.setLastName(request.getLastName());
            if (request.getFirstName() != null || request.getLastName() != null) {
                String fn = emp.getFirstName() != null ? emp.getFirstName() : "";
                String ln = emp.getLastName() != null ? emp.getLastName() : "";
                emp.setName((fn + " " + ln).trim());
            }
            if (request.getDesignation() != null) emp.setDesignation(request.getDesignation());
            if (request.getGender() != null) emp.setGender(request.getGender());
            if (request.getAddress() != null) emp.setAddress(request.getAddress());
            if (request.getJoiningDate() != null) emp.setJoiningDate(request.getJoiningDate());
            if (request.getDateOfBirth() != null) emp.setDateOfBirth(request.getDateOfBirth());

            if (request.getDepartmentId() != null) {
                Department dept = departmentRepository.findById(request.getDepartmentId()).orElse(null);
                if (dept != null) {
                    emp.setDepartmentRef(dept);
                    emp.setDepartment(dept.getDepartmentName());
                }
            } else if (request.getDepartment() != null) {
                emp.setDepartment(request.getDepartment());
            }

            if (request.getShiftId() != null) {
                Shift shift = shiftRepository.findById(request.getShiftId()).orElse(null);
                if (shift != null) emp.setAssignedShift(shift);
            }

            emp = employeeRepository.saveAndFlush(emp);
        }

        auditLogService.logAction(
                actorUsername,
                "UPDATE_" + role.name(),
                "USER",
                updatedUser.getId().toString(),
                "Updated details for " + role.name() + " account: " + updatedUser.getUsername(),
                null
        );

        return UserResponseDto.fromEntityWithEmployee(updatedUser, emp);
    }

    @Override
    @Transactional
    public UserResponseDto activateUser(Long id, Role role, String actorUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (user.getRole() != role) {
            throw new ResourceNotFoundException("User with id " + id + " does not belong to role " + role.name());
        }

        user.setActive(true);
        User savedUser = userRepository.saveAndFlush(user);

        // Synchronize linked Employee status to ACTIVE
        Employee emp = employeeRepository.findByUserUsername(user.getUsername()).orElse(null);
        if (emp != null) {
            emp.setStatus(EmployeeStatus.ACTIVE);
            emp = employeeRepository.saveAndFlush(emp);
        }

        auditLogService.logAction(
                actorUsername,
                "ACTIVATE_" + role.name(),
                "USER",
                savedUser.getId().toString(),
                "Activated " + role.name() + " account and employee profile for: " + savedUser.getUsername(),
                null
        );

        return UserResponseDto.fromEntityWithEmployee(savedUser, emp);
    }

    @Override
    @Transactional
    public UserResponseDto deactivateUser(Long id, Role role, String actorUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (user.getRole() != role) {
            throw new ResourceNotFoundException("User with id " + id + " does not belong to role " + role.name());
        }

        if (user.getUsername().equalsIgnoreCase(actorUsername)) {
            throw new InvalidAttendanceOperationException("You cannot deactivate your own currently active account.");
        }

        user.setActive(false);
        User savedUser = userRepository.saveAndFlush(user);

        // Synchronize linked Employee status to INACTIVE
        Employee emp = employeeRepository.findByUserUsername(user.getUsername()).orElse(null);
        if (emp != null) {
            emp.setStatus(EmployeeStatus.INACTIVE);
            emp = employeeRepository.saveAndFlush(emp);
        }

        auditLogService.logAction(
                actorUsername,
                "DEACTIVATE_" + role.name(),
                "USER",
                savedUser.getId().toString(),
                "Deactivated " + role.name() + " account and employee profile for: " + savedUser.getUsername(),
                null
        );

        return UserResponseDto.fromEntityWithEmployee(savedUser, emp);
    }
}
