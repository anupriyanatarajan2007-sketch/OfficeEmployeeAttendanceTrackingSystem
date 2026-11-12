package com.example.demo.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.demo.controller.AuthController;
import com.example.demo.dto.ApiResponse;
import com.example.demo.dto.EmployeeDto;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.LoginResponse;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.model.Employee;
import com.example.demo.model.EmployeeStatus;
import com.example.demo.model.Role;
import com.example.demo.model.ThemePreference;
import com.example.demo.model.User;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.EmployeeRepository;
import com.example.demo.repository.ShiftRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.security.JwtTokenProvider;
import com.example.demo.service.impl.EmployeeServiceImpl;

class AuthAndRegistrationServiceTest {

    private UserRepository userRepository;
    private EmployeeRepository employeeRepository;
    private DepartmentRepository departmentRepository;
    private ShiftRepository shiftRepository;
    private PasswordEncoder passwordEncoder;
    private JwtTokenProvider tokenProvider;

    private EmployeeService employeeService;
    private AuthController authController;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        employeeRepository = mock(EmployeeRepository.class);
        departmentRepository = mock(DepartmentRepository.class);
        shiftRepository = mock(ShiftRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        tokenProvider = mock(JwtTokenProvider.class);

        when(tokenProvider.generateToken(any())).thenReturn("mock.jwt.token");

        employeeService = new EmployeeServiceImpl(
                employeeRepository,
                departmentRepository,
                shiftRepository,
                userRepository,
                passwordEncoder
        );

        authController = new AuthController(
                tokenProvider,
                userRepository,
                employeeRepository,
                employeeService,
                passwordEncoder
        );
    }

    // =========================================================================
    // 1. REGISTRATION TESTS
    // =========================================================================

    @Test
    void testRegisterEmployee_ValidDetails_SavesUserAndEmployeeWithCorrectRelationship() {
        EmployeeDto dto = new EmployeeDto();
        dto.setEmpCode("EMP100");
        dto.setFirstName("Alice");
        dto.setLastName("Smith");
        dto.setEmail("alice.smith@example.com");
        dto.setPhone("+1 555-0100");
        dto.setDesignation("Software Engineer");
        dto.setUsername("alicesmith");
        dto.setPassword("SecretPassword123!");
        dto.setJoiningDate(LocalDate.of(2025, 1, 15));
        dto.setDateOfBirth(LocalDate.of(1995, 5, 20));
        dto.setGender("Female");
        dto.setAddress("456 Innovation Way");

        when(employeeRepository.existsByEmail("alice.smith@example.com")).thenReturn(false);
        when(userRepository.existsByEmail("alice.smith@example.com")).thenReturn(false);
        when(employeeRepository.existsByEmpCode("EMP100")).thenReturn(false);
        when(userRepository.existsByUsername("alicesmith")).thenReturn(false);

        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(55L);
            return u;
        });

        when(employeeRepository.saveAndFlush(any(Employee.class))).thenAnswer(invocation -> {
            Employee e = invocation.getArgument(0);
            e.setId(88L);
            return e;
        });

        Employee created = employeeService.createFromDto(dto);

        assertNotNull(created);
        assertEquals("EMP100", created.getEmpCode());
        assertEquals("alice.smith@example.com", created.getEmail());
        assertEquals("Alice", created.getFirstName());
        assertEquals("Smith", created.getLastName());
        assertEquals("Alice Smith", created.getName());
        assertEquals("+1 555-0100", created.getPhone());
        assertEquals("Software Engineer", created.getDesignation());
        assertEquals(LocalDate.of(2025, 1, 15), created.getJoiningDate());
        assertEquals(LocalDate.of(1995, 5, 20), created.getDateOfBirth());
        assertEquals("Female", created.getGender());
        assertEquals("456 Innovation Way", created.getAddress());
        assertEquals(EmployeeStatus.ACTIVE, created.getStatus());
        assertFalse(created.isFaceEnrolled());

        // Verify linked User
        assertNotNull(created.getUser());
        assertEquals(55L, created.getUser().getId());
        assertEquals("alicesmith", created.getUser().getUsername());
        assertEquals("alice.smith@example.com", created.getUser().getEmail());
        assertEquals(Role.ROLE_EMPLOYEE, created.getUser().getRole());
        assertEquals(ThemePreference.DARK, created.getUser().getThemePreference());
        assertTrue(created.getUser().isActive());
        assertTrue(passwordEncoder.matches("SecretPassword123!", created.getUser().getPassword()));

        verify(userRepository, times(1)).saveAndFlush(any(User.class));
        verify(employeeRepository, times(1)).saveAndFlush(any(Employee.class));
    }

    @Test
    void testRegisterEmployee_DuplicateEmail_ThrowsDuplicateResourceException() {
        EmployeeDto dto = new EmployeeDto();
        dto.setEmail("taken@example.com");
        dto.setPassword("Secret123!");

        when(employeeRepository.existsByEmail("taken@example.com")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> employeeService.createFromDto(dto));
        verify(userRepository, never()).saveAndFlush(any());
        verify(employeeRepository, never()).saveAndFlush(any());
    }

    @Test
    void testRegisterEmployee_DuplicateEmpCode_ThrowsDuplicateResourceException() {
        EmployeeDto dto = new EmployeeDto();
        dto.setEmail("new@example.com");
        dto.setEmpCode("EMP001");
        dto.setPassword("Secret123!");

        when(employeeRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(employeeRepository.existsByEmpCode("EMP001")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> employeeService.createFromDto(dto));
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void testRegisterEmployee_MissingPassword_ThrowsIllegalArgumentException() {
        EmployeeDto dto = new EmployeeDto();
        dto.setEmail("new@example.com");
        dto.setPassword(""); // empty password

        when(employeeRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> employeeService.createFromDto(dto));
        verify(userRepository, never()).saveAndFlush(any());
    }

    // =========================================================================
    // 2. LOGIN TESTS
    // =========================================================================

    @Test
    void testLogin_WithEmployeeCodeAndPassword_Success() {
        User user = new User("johndoe", passwordEncoder.encode("Password123!"), "john@example.com", Role.ROLE_EMPLOYEE);
        user.setId(10L);
        user.setActive(true);

        Employee emp = new Employee();
        emp.setId(20L);
        emp.setEmpCode("EMP005");
        emp.setName("John Doe");
        emp.setEmail("john@example.com");
        emp.setDepartment("Engineering");
        emp.setStatus(EmployeeStatus.ACTIVE);
        emp.setUser(user);

        when(employeeRepository.findOptionalByEmpCode("EMP005")).thenReturn(Optional.of(emp));

        LoginRequest request = new LoginRequest("EMP005", "Password123!");
        ResponseEntity<ApiResponse<LoginResponse>> response = authController.login(request);

        assertNotNull(response);
        assertNotNull(response.getBody());
        assertTrue(response.getBody().isSuccess());

        LoginResponse data = response.getBody().getData();
        assertEquals("mock.jwt.token", data.getToken());
        assertEquals("johndoe", data.getUsername());
        assertEquals("john@example.com", data.getEmail());
        assertEquals("EMP005", data.getEmpCode());
        assertEquals("John Doe", data.getName());
        assertEquals("EMPLOYEE", data.getRole());
    }

    @Test
    void testLogin_WithEmailAndPassword_Success() {
        User user = new User("sarah_hr", passwordEncoder.encode("HrPassword123!"), "sarah@company.com", Role.ROLE_HR);
        user.setId(12L);
        user.setActive(true);

        Employee emp = new Employee();
        emp.setId(22L);
        emp.setEmpCode("HR001");
        emp.setName("Sarah Jenkins");
        emp.setEmail("sarah@company.com");
        emp.setDepartment("Human Resources");
        emp.setStatus(EmployeeStatus.ACTIVE);
        emp.setUser(user);

        when(userRepository.findByEmail("sarah@company.com")).thenReturn(Optional.of(user));
        when(employeeRepository.findByUserId(12L)).thenReturn(Optional.of(emp));

        LoginRequest request = new LoginRequest("sarah@company.com", "HrPassword123!");
        ResponseEntity<ApiResponse<LoginResponse>> response = authController.login(request);

        assertNotNull(response);
        assertNotNull(response.getBody());
        assertTrue(response.getBody().isSuccess());

        LoginResponse data = response.getBody().getData();
        assertEquals("mock.jwt.token", data.getToken());
        assertEquals("sarah_hr", data.getUsername());
        assertEquals("sarah@company.com", data.getEmail());
        assertEquals("HR001", data.getEmpCode());
        assertEquals("Sarah Jenkins", data.getName());
        assertEquals("HR", data.getRole());
    }

    @Test
    void testLogin_IncorrectPassword_ThrowsBadCredentialsException() {
        User user = new User("johndoe", passwordEncoder.encode("CorrectPassword"), "john@example.com", Role.ROLE_EMPLOYEE);
        user.setActive(true);

        Employee emp = new Employee();
        emp.setEmpCode("EMP005");
        emp.setUser(user);

        when(employeeRepository.findOptionalByEmpCode("EMP005")).thenReturn(Optional.of(emp));

        LoginRequest request = new LoginRequest("EMP005", "WrongPassword");
        assertThrows(BadCredentialsException.class, () -> authController.login(request));
    }

    @Test
    void testLogin_UnregisteredEmail_ThrowsBadCredentialsException() {
        when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());
        when(employeeRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

        LoginRequest request = new LoginRequest("unknown@example.com", "SomePassword");
        assertThrows(BadCredentialsException.class, () -> authController.login(request));
    }

    @Test
    void testLogin_InvalidEmployeeCode_ThrowsBadCredentialsException() {
        when(employeeRepository.findOptionalByEmpCode("INVALID999")).thenReturn(Optional.empty());
        when(userRepository.findByUsername("INVALID999")).thenReturn(Optional.empty());

        LoginRequest request = new LoginRequest("INVALID999", "SomePassword");
        assertThrows(BadCredentialsException.class, () -> authController.login(request));
    }

    @Test
    void testLogin_InactiveUserAccount_ThrowsDisabledException() {
        User user = new User("inactive_user", passwordEncoder.encode("Password123!"), "inactive@example.com", Role.ROLE_EMPLOYEE);
        user.setActive(false); // Inactive User

        Employee emp = new Employee();
        emp.setEmpCode("EMP099");
        emp.setUser(user);
        emp.setStatus(EmployeeStatus.ACTIVE);

        when(employeeRepository.findOptionalByEmpCode("EMP099")).thenReturn(Optional.of(emp));

        LoginRequest request = new LoginRequest("EMP099", "Password123!");
        assertThrows(DisabledException.class, () -> authController.login(request));
    }

    @Test
    void testLogin_InactiveEmployeeStatus_ThrowsDisabledException() {
        User user = new User("deactivated_emp", passwordEncoder.encode("Password123!"), "deactivated@example.com", Role.ROLE_EMPLOYEE);
        user.setActive(true);

        Employee emp = new Employee();
        emp.setEmpCode("EMP088");
        emp.setUser(user);
        emp.setStatus(EmployeeStatus.INACTIVE); // Inactive Employee

        when(employeeRepository.findOptionalByEmpCode("EMP088")).thenReturn(Optional.of(emp));

        LoginRequest request = new LoginRequest("EMP088", "Password123!");
        assertThrows(DisabledException.class, () -> authController.login(request));
    }
}

