package com.example.demo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.dto.ApiResponse;
import com.example.demo.dto.LoginResponse;
import com.example.demo.dto.ThemeUpdateRequest;
import com.example.demo.dto.UserCreateRequest;
import com.example.demo.dto.UserResponseDto;
import com.example.demo.dto.UserUpdateRequest;
import com.example.demo.model.Employee;
import com.example.demo.model.Role;
import com.example.demo.model.ThemePreference;
import com.example.demo.model.User;
import com.example.demo.repository.EmployeeRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final UserService userService;

    public UserController(UserRepository userRepository,
                          EmployeeRepository employeeRepository,
                          UserService userService) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.userService = userService;
    }

    private String getAuthenticatedUsername() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return (authentication != null && authentication.isAuthenticated()) ? authentication.getName() : "system";
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<LoginResponse>> getCurrentUser() {
        String username = getAuthenticatedUsername();

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        Employee employee = employeeRepository.findByUserUsername(username).orElse(null);

        LoginResponse response = new LoginResponse(
                null,
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole().name(),
                employee != null ? employee.getEmpCode() : null,
                employee != null ? employee.getName() : user.getUsername(),
                employee != null ? employee.getDepartment() : null,
                user.getThemePreference().name()
        );

        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PutMapping("/me/theme")
    public ResponseEntity<ApiResponse<LoginResponse>> updateThemePreference(@Valid @RequestBody ThemeUpdateRequest request) {
        String username = getAuthenticatedUsername();

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        ThemePreference newTheme = ThemePreference.fromString(request.getThemePreference());
        user.setThemePreference(newTheme);
        userRepository.save(user);

        Employee employee = employeeRepository.findByUserUsername(username).orElse(null);

        LoginResponse response = new LoginResponse(
                null,
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole().name(),
                employee != null ? employee.getEmpCode() : null,
                employee != null ? employee.getName() : user.getUsername(),
                employee != null ? employee.getDepartment() : null,
                user.getThemePreference().name()
        );

        return ResponseEntity.ok(ApiResponse.ok("Theme preference updated to " + newTheme.name(), response));
    }

    // =========================================================================
    // ADMIN MANAGEMENT (Admin-Only)
    // =========================================================================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admins")
    public ResponseEntity<ApiResponse<List<UserResponseDto>>> getAdmins() {
        List<UserResponseDto> admins = userService.getUsersByRole(Role.ROLE_ADMIN);
        return ResponseEntity.ok(ApiResponse.ok(admins));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admins")
    public ResponseEntity<ApiResponse<UserResponseDto>> createAdmin(@Valid @RequestBody UserCreateRequest request) {
        String actor = getAuthenticatedUsername();
        UserResponseDto created = userService.createUser(Role.ROLE_ADMIN, request, actor);
        return ResponseEntity.ok(ApiResponse.ok("Admin account created successfully", created));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admins/{id}")
    public ResponseEntity<ApiResponse<UserResponseDto>> updateAdmin(@PathVariable Long id,
                                                                    @Valid @RequestBody UserUpdateRequest request) {
        String actor = getAuthenticatedUsername();
        UserResponseDto updated = userService.updateUser(id, Role.ROLE_ADMIN, request, actor);
        return ResponseEntity.ok(ApiResponse.ok("Admin account updated successfully", updated));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admins/{id}/activate")
    public ResponseEntity<ApiResponse<UserResponseDto>> activateAdmin(@PathVariable Long id) {
        String actor = getAuthenticatedUsername();
        UserResponseDto activated = userService.activateUser(id, Role.ROLE_ADMIN, actor);
        return ResponseEntity.ok(ApiResponse.ok("Admin account activated successfully", activated));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admins/{id}/deactivate")
    public ResponseEntity<ApiResponse<UserResponseDto>> deactivateAdmin(@PathVariable Long id) {
        String actor = getAuthenticatedUsername();
        UserResponseDto deactivated = userService.deactivateUser(id, Role.ROLE_ADMIN, actor);
        return ResponseEntity.ok(ApiResponse.ok("Admin account deactivated successfully", deactivated));
    }

    // =========================================================================
    // HR MANAGEMENT (Admin-Only: HR users cannot create or manage HR/Admin accounts)
    // =========================================================================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/hrs")
    public ResponseEntity<ApiResponse<List<UserResponseDto>>> getHrs() {
        List<UserResponseDto> hrs = userService.getUsersByRole(Role.ROLE_HR);
        return ResponseEntity.ok(ApiResponse.ok(hrs));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/hrs")
    public ResponseEntity<ApiResponse<UserResponseDto>> createHr(@Valid @RequestBody UserCreateRequest request) {
        String actor = getAuthenticatedUsername();
        UserResponseDto created = userService.createUser(Role.ROLE_HR, request, actor);
        return ResponseEntity.ok(ApiResponse.ok("HR account created successfully", created));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/hrs/{id}")
    public ResponseEntity<ApiResponse<UserResponseDto>> updateHr(@PathVariable Long id,
                                                                 @Valid @RequestBody UserUpdateRequest request) {
        String actor = getAuthenticatedUsername();
        UserResponseDto updated = userService.updateUser(id, Role.ROLE_HR, request, actor);
        return ResponseEntity.ok(ApiResponse.ok("HR account updated successfully", updated));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/hrs/{id}/activate")
    public ResponseEntity<ApiResponse<UserResponseDto>> activateHr(@PathVariable Long id) {
        String actor = getAuthenticatedUsername();
        UserResponseDto activated = userService.activateUser(id, Role.ROLE_HR, actor);
        return ResponseEntity.ok(ApiResponse.ok("HR account activated successfully", activated));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/hrs/{id}/deactivate")
    public ResponseEntity<ApiResponse<UserResponseDto>> deactivateHr(@PathVariable Long id) {
        String actor = getAuthenticatedUsername();
        UserResponseDto deactivated = userService.deactivateUser(id, Role.ROLE_HR, actor);
        return ResponseEntity.ok(ApiResponse.ok("HR account deactivated successfully", deactivated));
    }
}
