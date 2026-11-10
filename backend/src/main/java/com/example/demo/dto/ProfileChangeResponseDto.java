package com.example.demo.dto;

import java.time.LocalDateTime;

import com.example.demo.model.ProfileChangeRequest;

public class ProfileChangeResponseDto {

    private Long id;
    private Long employeeId;
    private String employeeCode;
    private String employeeName;
    private String requestedBy;
    private String targetRole;
    private String fieldName;
    private String currentValue;
    private String requestedValue;
    private String reason;
    private String status;
    private String reviewer;
    private String rejectionReason;
    private LocalDateTime createdAt;
    private LocalDateTime reviewedAt;

    public ProfileChangeResponseDto() {}

    public static ProfileChangeResponseDto fromEntity(ProfileChangeRequest request) {
        if (request == null) return null;
        ProfileChangeResponseDto dto = new ProfileChangeResponseDto();
        dto.setId(request.getId());
        if (request.getEmployee() != null) {
            dto.setEmployeeId(request.getEmployee().getId());
            dto.setEmployeeCode(request.getEmployee().getEmpCode());
            dto.setEmployeeName(request.getEmployee().getName());
        }
        dto.setRequestedBy(request.getRequestedBy());
        dto.setTargetRole(request.getTargetRole() != null ? request.getTargetRole().name() : null);
        dto.setFieldName(request.getFieldName());
        dto.setCurrentValue(request.getCurrentValue());
        dto.setRequestedValue(request.getRequestedValue());
        dto.setReason(request.getReason());
        dto.setStatus(request.getStatus() != null ? request.getStatus().name() : null);
        dto.setReviewer(request.getReviewer());
        dto.setRejectionReason(request.getRejectionReason());
        dto.setCreatedAt(request.getCreatedAt());
        dto.setReviewedAt(request.getReviewedAt());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getEmployeeId() { return employeeId; }
    public void setEmployeeId(Long employeeId) { this.employeeId = employeeId; }

    public String getEmployeeCode() { return employeeCode; }
    public void setEmployeeCode(String employeeCode) { this.employeeCode = employeeCode; }

    public String getEmployeeName() { return employeeName; }
    public void setEmployeeName(String employeeName) { this.employeeName = employeeName; }

    public String getRequestedBy() { return requestedBy; }
    public void setRequestedBy(String requestedBy) { this.requestedBy = requestedBy; }

    public String getTargetRole() { return targetRole; }
    public void setTargetRole(String targetRole) { this.targetRole = targetRole; }

    public String getFieldName() { return fieldName; }
    public void setFieldName(String fieldName) { this.fieldName = fieldName; }

    public String getCurrentValue() { return currentValue; }
    public void setCurrentValue(String currentValue) { this.currentValue = currentValue; }

    public String getRequestedValue() { return requestedValue; }
    public void setRequestedValue(String requestedValue) { this.requestedValue = requestedValue; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReviewer() { return reviewer; }
    public void setReviewer(String reviewer) { this.reviewer = reviewer; }

    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
}
