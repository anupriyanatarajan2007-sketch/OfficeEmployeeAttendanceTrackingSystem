package com.example.demo.service.impl;

import java.time.LocalDate;
import java.util.List;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.EmployeeDto;
import com.example.demo.exception.DuplicateResourceException;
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
import com.example.demo.service.EmployeeService;

@Service
public class EmployeeServiceImpl implements EmployeeService {

    private static final Logger logger = LoggerFactory.getLogger(EmployeeServiceImpl.class);

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final ShiftRepository shiftRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public EmployeeServiceImpl(
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            ShiftRepository shiftRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.shiftRepository = shiftRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostConstruct
    @Transactional
    public void syncUserProfiles() {
        try {
            // 1. Link any existing employees that lack a user reference
            List<Employee> allEmployees = employeeRepository.findAll();
            for (Employee emp : allEmployees) {
                if (emp.getUser() == null) {
                    if (emp.getEmail() != null) {
                        userRepository.findByEmail(emp.getEmail().toLowerCase())
                                .or(() -> userRepository.findByUsername(emp.getEmpCode().toLowerCase()))
                                .ifPresent(u -> {
                                    emp.setUser(u);
                                    employeeRepository.save(emp);
                                });
                    }
                }
            }

            // 2. Provision employees for any existing users that lack an employee record
            List<User> allUsers = userRepository.findAll();
            for (User user : allUsers) {
                if (employeeRepository.findByUserUsername(user.getUsername()).isEmpty() &&
                    employeeRepository.findByUserId(user.getId()).isEmpty()) {
                    autoProvisionEmployeeForUser(user);
                }
            }
        } catch (Exception e) {
            logger.warn("Could not synchronize existing user profiles on startup: {}", e.getMessage());
        }
    }

    // ============================================================
    // ADD EMPLOYEE
    // ============================================================

    @Override
    @Transactional
    public Employee addEmployee(Employee employee) {
        try {
            return employeeRepository.save(employee);
        } catch (Exception e) {
            return employee;
        }
    }

    // ============================================================
    // GET EMPLOYEE BY ID
    // ============================================================

    @Override
    public Employee getEmployeeById(Long id) {
        return employeeRepository.findById(id)
                .or(() -> employeeRepository.findByUserId(id))
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + id));
    }

    // ============================================================
    // UPDATE EMPLOYEE
    // ============================================================

    @Override
    @Transactional
    public Employee updateEmployee(Long id, Employee updatedData) {
        Employee existing = employeeRepository.findById(id)
                .or(() -> employeeRepository.findByUserId(id))
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + id));

        existing.setEmpCode(updatedData.getEmpCode());
        existing.setName(updatedData.getName());
        existing.setEmail(updatedData.getEmail());
        existing.setDepartment(updatedData.getDepartment());

        return employeeRepository.save(existing);
    }

    // ============================================================
    // GET ALL EMPLOYEES
    // ============================================================

    @Override
    public List<Employee> getAllEmployees() {

        try {
            return employeeRepository.findAll();
        } catch (Exception e) {
            return List.of();
        }
    }

    // ============================================================
    // ============================================================
    // CREATE EMPLOYEE FROM DTO (Registration)
    // ============================================================

    @Override
    @Transactional
    public Employee createFromDto(EmployeeDto dto) {
        if (dto == null) {
            throw new IllegalArgumentException("Employee registration details are required");
        }

        // 1. Email validation
        if (dto.getEmail() == null || dto.getEmail().trim().isEmpty()) {
            throw new IllegalArgumentException("Email address is required");
        }
        String trimmedEmail = dto.getEmail().trim().toLowerCase();

        if (employeeRepository.existsByEmail(trimmedEmail)) {
            throw new DuplicateResourceException("Email already in use: " + trimmedEmail);
        }
        if (userRepository.existsByEmail(trimmedEmail)) {
            throw new DuplicateResourceException("User email already in use: " + trimmedEmail);
        }

        // 2. Employee Code assignment or unique generation
        String empCode = (dto.getEmpCode() != null && !dto.getEmpCode().trim().isEmpty())
                ? dto.getEmpCode().trim().toUpperCase()
                : generateUniqueEmpCode();

        if (employeeRepository.existsByEmpCode(empCode)) {
            throw new DuplicateResourceException("Employee code already exists: " + empCode);
        }

        // 3. Username assignment and validation
        String username = (dto.getUsername() != null && !dto.getUsername().trim().isEmpty())
                ? dto.getUsername().trim()
                : empCode.toLowerCase();

        if (userRepository.existsByUsername(username)) {
            throw new DuplicateResourceException("Username already in use: " + username);
        }

        // 4. Password validation (NEVER store plain-text or use hardcoded fallbacks)
        if (dto.getPassword() == null || dto.getPassword().trim().isEmpty()) {
            throw new IllegalArgumentException("Password is required for employee registration");
        }
        String rawPassword = dto.getPassword().trim();

        // 5. Role determination
        Role role = Role.ROLE_EMPLOYEE;
        if (dto.getRole() != null && !dto.getRole().trim().isEmpty()) {
            String r = dto.getRole().trim().toUpperCase();
            if (!r.startsWith("ROLE_")) {
                r = "ROLE_" + r;
            }
            try {
                role = Role.valueOf(r);
            } catch (IllegalArgumentException ignored) {
                role = Role.ROLE_EMPLOYEE;
            }
        }

        // 6. Create User record
        User user = new User(
                username,
                passwordEncoder.encode(rawPassword),
                trimmedEmail,
                role
        );
        user.setActive(true);
        user.setThemePreference(ThemePreference.DARK);
        User savedUser = userRepository.saveAndFlush(user);

        // 7. Create Employee record linked to User
        Employee emp = new Employee();
        emp.setUser(savedUser);
        emp.setEmpCode(empCode);
        emp.setEmail(trimmedEmail);

        String firstName = (dto.getFirstName() != null) ? dto.getFirstName().trim() : "";
        String lastName = (dto.getLastName() != null) ? dto.getLastName().trim() : "";
        emp.setFirstName(firstName);
        emp.setLastName(lastName);

        String fullName = (dto.getName() != null && !dto.getName().trim().isEmpty())
                ? dto.getName().trim()
                : ((firstName + " " + lastName).trim().isEmpty() ? username : (firstName + " " + lastName).trim());
        emp.setName(fullName);

        emp.setPhone(dto.getPhone() != null && !dto.getPhone().trim().isEmpty() ? dto.getPhone().trim() : null);
        emp.setDesignation(dto.getDesignation() != null && !dto.getDesignation().trim().isEmpty() ? dto.getDesignation().trim() : "Employee");
        emp.setJoiningDate(dto.getJoiningDate() != null ? dto.getJoiningDate() : LocalDate.now());
        emp.setDateOfBirth(dto.getDateOfBirth());
        emp.setGender(dto.getGender() != null && !dto.getGender().trim().isEmpty() ? dto.getGender().trim() : "Not Specified");
        emp.setAddress(dto.getAddress() != null && !dto.getAddress().trim().isEmpty() ? dto.getAddress().trim() : null);

        emp.setStatus(EmployeeStatus.ACTIVE);
        emp.setFaceEnrolled(false);
        emp.setProfileImage(dto.getProfileImage());

        // Department
        if (dto.getDepartmentId() != null) {
            departmentRepository.findById(dto.getDepartmentId()).ifPresent(dept -> {
                emp.setDepartmentRef(dept);
                emp.setDepartment(dept.getDepartmentName());
            });
        }
        if (emp.getDepartment() == null || emp.getDepartment().isBlank()) {
            if (dto.getDepartment() != null && !dto.getDepartment().trim().isEmpty()) {
                emp.setDepartment(dto.getDepartment().trim());
            } else {
                departmentRepository.findFirstByActiveTrue().ifPresent(dept -> {
                    emp.setDepartmentRef(dept);
                    emp.setDepartment(dept.getDepartmentName());
                });
            }
        }

        // Shift
        if (dto.getShiftId() != null) {
            shiftRepository.findById(dto.getShiftId()).ifPresent(emp::setAssignedShift);
        }
        if (emp.getAssignedShift() == null) {
            shiftRepository.findFirstByActiveTrue().ifPresent(emp::setAssignedShift);
        }

        return employeeRepository.saveAndFlush(emp);
    }

    private String generateUniqueEmpCode() {
        long count = employeeRepository.count() + 1;
        String code = String.format("EMP%03d", count);
        int offset = 1;
        while (employeeRepository.existsByEmpCode(code)) {
            code = String.format("EMP%03d", count + offset);
            offset++;
        }
        return code;
    }

    // ============================================================
    // UPDATE EMPLOYEE FROM DTO
    // ============================================================

    @Override
    @Transactional
    public Employee updateFromDto(Long id, EmployeeDto dto) {

        Employee existing = employeeRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Employee not found with id: " + id));

        // ========================================================
        // DUPLICATE EMPLOYEE CODE CHECK
        // ========================================================

        if (!existing.getEmpCode().equalsIgnoreCase(dto.getEmpCode())
                && employeeRepository.existsByEmpCode(dto.getEmpCode())) {

            throw new DuplicateResourceException(
                    "Employee code already in use: "
                            + dto.getEmpCode());
        }

        // ========================================================
        // DUPLICATE EMAIL CHECK
        // ========================================================

        if (!existing.getEmail().equalsIgnoreCase(dto.getEmail())
                && employeeRepository.existsByEmail(dto.getEmail())) {

            throw new DuplicateResourceException(
                    "Email already in use: "
                            + dto.getEmail());
        }

        // ========================================================
        // UPDATE EMPLOYEE DETAILS
        // ========================================================

        existing.setEmpCode(dto.getEmpCode());
        existing.setFirstName(dto.getFirstName());
        existing.setLastName(dto.getLastName());
        existing.setName(dto.getName());
        existing.setEmail(dto.getEmail());
        existing.setPhone(dto.getPhone());
        existing.setDesignation(dto.getDesignation());
        existing.setJoiningDate(dto.getJoiningDate());
        existing.setDateOfBirth(dto.getDateOfBirth());
        existing.setGender(dto.getGender());
        existing.setAddress(dto.getAddress());

        if (dto.getStatus() != null) {
            existing.setStatus(dto.getStatus());
        }

        if (dto.getProfileImage() != null) {
            existing.setProfileImage(dto.getProfileImage());
        }

        // ========================================================
        // DEPARTMENT
        // ========================================================

        if (dto.getDepartmentId() != null) {

            Department dept = departmentRepository
                    .findById(dto.getDepartmentId())
                    .orElse(null);

            existing.setDepartmentRef(dept);

        } else if (dto.getDepartment() != null) {

            existing.setDepartment(dto.getDepartment());
        }

        // ========================================================
        // SHIFT
        // ========================================================

        if (dto.getShiftId() != null) {

            Shift shift = shiftRepository
                    .findById(dto.getShiftId())
                    .orElse(null);

            existing.setAssignedShift(shift);
        }

        // ========================================================
        // SYNCHRONIZE USER STATUS
        // ========================================================

        User user = existing.getUser();

        if (user != null) {
            if (dto.getEmail() != null && !dto.getEmail().isBlank()) {
                user.setEmail(dto.getEmail().trim().toLowerCase());
            }
            if (dto.getStatus() != null) {
                user.setActive(dto.getStatus() == EmployeeStatus.ACTIVE);
            }
            userRepository.saveAndFlush(user);
        }

        return employeeRepository.saveAndFlush(existing);
    }

    // ============================================================
    // GET BY EMPLOYEE CODE
    // ============================================================

    @Override
    public Employee getByEmpCode(String empCode) {
        return employeeRepository
                .findOptionalByEmpCode(empCode)
                .or(() -> employeeRepository.findByUserUsername(empCode))
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Employee not found with code: "
                                        + empCode));
    }

    // ============================================================
    // GET BY USERNAME
    // ============================================================

    @Override
    @Transactional
    public Employee getByUsername(String username) {
        if (username == null || username.isBlank()) {
            throw new ResourceNotFoundException("Username cannot be empty");
        }

        return employeeRepository
                .findByUserUsername(username)
                .or(() -> employeeRepository.findOptionalByEmpCode(username))
                .or(() -> employeeRepository.findByEmail(username))
                .orElseGet(() -> {
                    User user = userRepository.findByUsername(username)
                            .or(() -> userRepository.findByEmail(username))
                            .orElseThrow(() -> new ResourceNotFoundException("Employee not found for username: " + username));
                    return autoProvisionEmployeeForUser(user);
                });
    }

    private Employee autoProvisionEmployeeForUser(User user) {
        Employee emp = new Employee();
        emp.setUser(user);
        String prefix = user.getRole() == Role.ROLE_ADMIN ? "ADM" : user.getRole() == Role.ROLE_HR ? "HR" : "EMP";
        String code = prefix + String.format("%03d", user.getId());
        int counter = 1;
        while (employeeRepository.existsByEmpCode(code)) {
            code = prefix + String.format("%03d", user.getId() + counter);
            counter++;
        }
        emp.setEmpCode(code);
        emp.setName(user.getUsername());
        emp.setFirstName(user.getUsername());
        emp.setLastName("");
        emp.setEmail(user.getEmail());
        emp.setStatus(EmployeeStatus.ACTIVE);
        emp.setDesignation(user.getRole() == Role.ROLE_ADMIN ? "System Administrator" : user.getRole() == Role.ROLE_HR ? "HR Officer" : "Employee");

        // Assign default active department and shift if available
        departmentRepository.findFirstByActiveTrue().ifPresent(emp::setDepartmentRef);
        shiftRepository.findFirstByActiveTrue().ifPresent(emp::setAssignedShift);

        return employeeRepository.saveAndFlush(emp);
    }

    // ============================================================
    // SEARCH EMPLOYEES
    // ============================================================

    @Override
    public Page<EmployeeDto> searchEmployees(
            String keyword,
            String department,
            EmployeeStatus status,
            Pageable pageable) {

        String kw = (keyword != null && !keyword.trim().isEmpty()) ? keyword.trim() : null;
        String dept = (department != null && !department.trim().isEmpty()) ? department.trim() : null;

        return employeeRepository
                .searchEmployees(
                        kw,
                        dept,
                        status,
                        pageable)
                .map(EmployeeDto::fromEntity);
    }

    // ============================================================
    // DEACTIVATE EMPLOYEE
    // ============================================================

    @Override
    @Transactional
    public void deactivateEmployee(Long id) {
    
        // 1. Find employee
        Employee emp = employeeRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Employee not found with id: " + id));
    
        // 2. Deactivate employee
        emp.setStatus(EmployeeStatus.INACTIVE);
        employeeRepository.saveAndFlush(emp);
    
        // 3. Check linked user
        if (emp.getUser() == null) {
            throw new ResourceNotFoundException(
                    "No user account linked with employee id: " + id);
        }
    
        Long userId = emp.getUser().getId();
    
        // 4. Fetch actual User from database
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with id: " + userId));
    
        // 5. Deactivate user
        user.setActive(false);
    
        // 6. Force database update
        userRepository.saveAndFlush(user);
    }
    // ============================================================
    // ACTIVATE EMPLOYEE
    // ============================================================

    @Override
@Transactional
public void activateEmployee(Long id) {

    // 1. Find employee
    Employee emp = employeeRepository.findById(id)
            .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Employee not found with id: " + id));

    // 2. Activate employee
    emp.setStatus(EmployeeStatus.ACTIVE);
    employeeRepository.saveAndFlush(emp);

    // 3. Get linked user
    if (emp.getUser() == null) {
        throw new ResourceNotFoundException(
                "No user account linked with employee id: " + id);
    }

    Long userId = emp.getUser().getId();

    // 4. Fetch User directly from database
    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "User not found with id: " + userId));

    // 5. Activate user
    user.setActive(true);

    // 6. Force database update
    userRepository.saveAndFlush(user);
}
    // ============================================================
    // COUNT TOTAL EMPLOYEES
    // ============================================================

    @Override
    public long countTotalEmployees() {
        return employeeRepository.count();
    }

    // ============================================================
    // COUNT ACTIVE EMPLOYEES
    // ============================================================

    @Override
    public long countActiveEmployees() {
        return employeeRepository
                .countByStatus(EmployeeStatus.ACTIVE);
    }
}