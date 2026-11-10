package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ProfileChangeSubmitRequest {

    @NotBlank(message = "Field name is required")
    private String fieldName;

    private String currentValue;

    @NotBlank(message = "Requested value is required")
    @Size(max = 1000, message = "Requested value cannot exceed 1000 characters")
    private String requestedValue;

    @NotBlank(message = "Reason for change is required")
    @Size(max = 1000, message = "Reason cannot exceed 1000 characters")
    private String reason;

    public ProfileChangeSubmitRequest() {}

    public ProfileChangeSubmitRequest(String fieldName, String currentValue, String requestedValue, String reason) {
        this.fieldName = fieldName;
        this.currentValue = currentValue;
        this.requestedValue = requestedValue;
        this.reason = reason;
    }

    public String getFieldName() { return fieldName; }
    public void setFieldName(String fieldName) { this.fieldName = fieldName; }

    public String getCurrentValue() { return currentValue; }
    public void setCurrentValue(String currentValue) { this.currentValue = currentValue; }

    public String getRequestedValue() { return requestedValue; }
    public void setRequestedValue(String requestedValue) { this.requestedValue = requestedValue; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
