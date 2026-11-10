package com.example.demo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.dto.ApiResponse;
import com.example.demo.dto.ProfileChangeResponseDto;
import com.example.demo.dto.ProfileChangeSubmitRequest;
import com.example.demo.service.ProfileChangeRequestService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/profile-requests")
public class ProfileChangeRequestController {

    private final ProfileChangeRequestService service;

    public ProfileChangeRequestController(ProfileChangeRequestService service) {
        this.service = service;
    }

    private String getRole(Authentication auth) {
        return auth.getAuthorities().stream()
                .map(Object::toString)
                .findFirst()
                .orElse("ROLE_EMPLOYEE");
    }

    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<ProfileChangeResponseDto>> applyChangeRequest(
            Authentication authentication,
            @Valid @RequestBody ProfileChangeSubmitRequest request) {
        ProfileChangeResponseDto result = service.submitRequest(authentication.getName(), request);
        return ResponseEntity.ok(ApiResponse.ok("Profile change request submitted successfully", result));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<ProfileChangeResponseDto>>> getMyRequests(Authentication authentication) {
        List<ProfileChangeResponseDto> list = service.getMyRequests(authentication.getName());
        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @GetMapping("/review")
    public ResponseEntity<ApiResponse<List<ProfileChangeResponseDto>>> getReviewRequests(Authentication authentication) {
        List<ProfileChangeResponseDto> list = service.getReviewRequests(authentication.getName(), getRole(authentication));
        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @PutMapping("/{id}/approve")
    public ResponseEntity<ApiResponse<ProfileChangeResponseDto>> approveRequest(
            @PathVariable Long id,
            Authentication authentication) {
        ProfileChangeResponseDto result = service.approveRequest(id, authentication.getName(), getRole(authentication));
        return ResponseEntity.ok(ApiResponse.ok("Profile change request approved and employee record updated", result));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @PutMapping("/{id}/reject")
    public ResponseEntity<ApiResponse<ProfileChangeResponseDto>> rejectRequest(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "Rejected by reviewer") String reason,
            Authentication authentication) {
        ProfileChangeResponseDto result = service.rejectRequest(id, authentication.getName(), getRole(authentication), reason);
        return ResponseEntity.ok(ApiResponse.ok("Profile change request rejected", result));
    }
}
