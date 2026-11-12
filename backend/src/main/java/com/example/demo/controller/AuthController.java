package com.example.demo.controller;

import java.util.ArrayList;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.dto.ApiResponse;
import com.example.demo.dto.EmployeeDto;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.LoginResponse;
import com.example.demo.dto.ThemeUpdateRequest;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.Employee;
import com.example.demo.model.EmployeeStatus;
import com.example.demo.model.Role;
import com.example.demo.model.ThemePreference;
import com.example.demo.model.User;
import com.example.demo.repository.EmployeeRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.security.JwtTokenProvider;
import com.example.demo.service.EmployeeService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final JwtTokenProvider tokenProvider;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeService employeeService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(JwtTokenProvider tokenProvider,
                          UserRepository userRepository,
                          EmployeeRepository employeeRepository,
                          EmployeeService employeeService,
                          PasswordEncoder passwordEncoder) {
        this.tokenProvider = tokenProvider;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.employeeService = employeeService;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Authenticate user via either Employee Code + Password or Email + Password (or Username + Password).
     */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest loginRequest) {
        // 1. Receive identifier and password
        String identifier = loginRequest.getUsername() != null ? loginRequest.getUsername().trim() : "";
        String rawPassword = loginRequest.getPassword() != null ? loginRequest.getPassword() : "";

        if (identifier.isBlank() || rawPassword.isBlank()) {
            throw new BadCredentialsException("Please enter your Employee Code or Email and password");
        }

        // 2, 3, 4. Find user by Employee Code or Email
        User user = null;
        Employee employee = null;

        if (identifier.contains("@")) {
            // 4. If email, find corresponding User by email
            String emailLower = identifier.toLowerCase();
            user = userRepository.findByEmail(emailLower)
                    .or(() -> employeeRepository.findByEmail(emailLower).map(Employee::getUser))
                    .orElse(null);
            if (user != null) {
                String uName = user.getUsername();
                Long uId = user.getId();
                employee = employeeRepository.findByUserId(uId)
                        .or(() -> employeeRepository.findByUserUsername(uName))
                        .or(() -> employeeRepository.findByEmail(emailLower))
                        .orElse(null);
            }
        } else {
            // 3. If Employee Code, find Employee and retrieve its associated User
            employee = employeeRepository.findOptionalByEmpCode(identifier.toUpperCase())
                    .or(() -> employeeRepository.findOptionalByEmpCode(identifier))
                    .orElse(null);
            if (employee != null && employee.getUser() != null) {
                user = employee.getUser();
            } else {
                // Also check if identifier matches a username directly
                user = userRepository.findByUsername(identifier).orElse(null);
                if (user != null) {
                    String uName = user.getUsername();
                    Long uId = user.getId();
                    employee = employeeRepository.findByUserId(uId)
                            .or(() -> employeeRepository.findByUserUsername(uName))
                            .orElse(null);
                }
            }
        }

        // Fallback: If still null, try all lookup methods
        if (user == null) {
            String idUpper = identifier.toUpperCase();
            String idLower = identifier.toLowerCase();
            user = userRepository.findByUsername(identifier)
                    .or(() -> userRepository.findByEmail(idLower))
                    .or(() -> employeeRepository.findOptionalByEmpCode(idUpper).map(Employee::getUser))
                    .or(() -> employeeRepository.findOptionalByEmpCode(identifier).map(Employee::getUser))
                    .or(() -> employeeRepository.findByEmail(idLower).map(Employee::getUser))
                    .orElse(null);
            if (user != null && employee == null) {
                String uName = user.getUsername();
                Long uId = user.getId();
                employee = employeeRepository.findByUserId(uId)
                        .or(() -> employeeRepository.findByUserUsername(uName))
                        .orElse(null);
            }
        }

        if (user == null) {
            throw new BadCredentialsException("Invalid credentials: No account found with the provided Employee Code or Email");
        }

        // 5. Verify the password using BCryptPasswordEncoder.matches()
        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new BadCredentialsException("Invalid credentials: Password does not match");
        }

        // 6. Check User.active
        if (!user.isActive()) {
            throw new DisabledException("Account is inactive. Please contact administration.");
        }

        // 7. Check Employee.status
        if (employee != null && employee.getStatus() != null && employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw new DisabledException("Employee account status is " + employee.getStatus() + ". Please contact administration.");
        }

        // 8. Validate account role and permissions
        if (user.getRole() == null) {
            user.setRole(Role.ROLE_EMPLOYEE);
        }

        // 9. Generate JWT token after successful authentication
        List<GrantedAuthority> authorities = new ArrayList<>();
        String roleStr = user.getRole().name();
        authorities.add(new SimpleGrantedAuthority(roleStr));
        if (roleStr.startsWith("ROLE_")) {
            authorities.add(new SimpleGrantedAuthority(roleStr.substring(5)));
        } else {
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleStr));
        }

        org.springframework.security.core.userdetails.User userPrincipal =
                new org.springframework.security.core.userdetails.User(
                        user.getUsername(),
                        user.getPassword(),
                        user.isActive(),
                        true,
                        true,
                        true,
                        authorities
                );

        UsernamePasswordAuthenticationToken authenticationToken =
                new UsernamePasswordAuthenticationToken(userPrincipal, null, authorities);
        SecurityContextHolder.getContext().setAuthentication(authenticationToken);

        String jwt = tokenProvider.generateToken(authenticationToken);

        // 10. Return the authenticated user's actual details
        String roleClean = user.getRole().name().replace("ROLE_", "");
        String empCode = employee != null ? employee.getEmpCode() : null;
        String employeeName = employee != null ? employee.getName() : user.getUsername();
        String department = employee != null ? employee.getDepartment() : null;
        String theme = user.getThemePreference() != null ? user.getThemePreference().name() : "DARK";

        LoginResponse response = new LoginResponse(
                jwt,
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                roleClean,
                empCode,
                employeeName,
                department,
                theme
        );

        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    /**
     * Public Registration endpoint for new employees.
     */
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<Employee>> register(@Valid @RequestBody EmployeeDto dto) {
        Employee created = employeeService.createFromDto(dto);
        return ResponseEntity.ok(ApiResponse.ok("Employee registered successfully", created));
    }

    /**
     * Get current authenticated user details.
     */
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<LoginResponse>> getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication != null ? authentication.getName() : null;
        if (username == null) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.UNAUTHORIZED).build();
        }

        User user = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmail(username.toLowerCase()))
                .or(() -> employeeRepository.findOptionalByEmpCode(username).map(Employee::getUser))
                .orElseThrow(() -> new ResourceNotFoundException("User not found with identifier: " + username));

        Employee employee = null;
        try {
            employee = employeeService.getByUsername(user.getUsername());
        } catch (Exception ex) {
            employee = employeeRepository.findByUserId(user.getId())
                    .or(() -> employeeRepository.findByUserUsername(user.getUsername()))
                    .orElse(null);
        }

        String roleClean = user.getRole() != null ? user.getRole().name().replace("ROLE_", "") : "EMPLOYEE";
        LoginResponse response = new LoginResponse(
                null,
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                roleClean,
                employee != null ? employee.getEmpCode() : null,
                employee != null ? employee.getName() : user.getUsername(),
                employee != null ? employee.getDepartment() : null,
                user.getThemePreference() != null ? user.getThemePreference().name() : "DARK"
        );

        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PutMapping("/me/theme")
    public ResponseEntity<ApiResponse<LoginResponse>> updateThemePreference(@Valid @RequestBody ThemeUpdateRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("Unauthorized: Authentication required");
        }
        String username = authentication.getName();

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        ThemePreference newTheme = ThemePreference.fromString(request.getThemePreference());
        user.setThemePreference(newTheme);
        userRepository.save(user);

        Employee employee = null;
        try {
            employee = employeeService.getByUsername(username);
        } catch (Exception ex) {
            employee = employeeRepository.findByUserUsername(username).orElse(null);
        }

        String roleClean = user.getRole() != null ? user.getRole().name().replace("ROLE_", "") : "EMPLOYEE";
        LoginResponse response = new LoginResponse(
                null,
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                roleClean,
                employee != null ? employee.getEmpCode() : null,
                employee != null ? employee.getName() : user.getUsername(),
                employee != null ? employee.getDepartment() : null,
                user.getThemePreference().name()
        );

        return ResponseEntity.ok(ApiResponse.ok("Theme preference updated to " + newTheme.name(), response));
    }
}
