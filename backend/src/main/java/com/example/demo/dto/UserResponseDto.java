package com.example.demo.dto;

import java.time.LocalDateTime;

import com.example.demo.model.Employee;
import com.example.demo.model.User;

public class UserResponseDto {
    private Long id;
    private String username;
    private String email;
    private String role;
    private boolean active;
    private LocalDateTime createdAt;

    // Linked Employee Details
    private Long employeeId;
    private String empCode;
    private String name;
    private String firstName;
    private String lastName;
    private String phone;
    private String department;
    private Long departmentId;
    private String designation;
    private Long shiftId;
    private String shiftName;
    private boolean faceEnrolled;
    private String employeeStatus;

    public UserResponseDto() {}

    public static UserResponseDto fromEntity(User user) {
        if (user == null) return null;
        UserResponseDto dto = new UserResponseDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setRole(user.getRole() != null ? user.getRole().name() : null);
        dto.setActive(user.isActive());
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }

    public static UserResponseDto fromEntityWithEmployee(User user, Employee employee) {
        UserResponseDto dto = fromEntity(user);
        if (dto == null) return null;
        if (employee != null) {
            dto.setEmployeeId(employee.getId());
            dto.setEmpCode(employee.getEmpCode());
            dto.setName(employee.getName());
            dto.setFirstName(employee.getFirstName());
            dto.setLastName(employee.getLastName());
            dto.setPhone(employee.getPhone());
            dto.setDepartment(employee.getDepartment());
            if (employee.getDepartmentRef() != null) {
                dto.setDepartmentId(employee.getDepartmentRef().getId());
                dto.setDepartment(employee.getDepartmentRef().getDepartmentName());
            }
            dto.setDesignation(employee.getDesignation());
            if (employee.getAssignedShift() != null) {
                dto.setShiftId(employee.getAssignedShift().getId());
                dto.setShiftName(employee.getAssignedShift().getShiftName());
            }
            dto.setFaceEnrolled(employee.isFaceEnrolled());
            dto.setEmployeeStatus(employee.getStatus() != null ? employee.getStatus().name() : null);
        }
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public Long getEmployeeId() { return employeeId; }
    public void setEmployeeId(Long employeeId) { this.employeeId = employeeId; }

    public String getEmpCode() { return empCode; }
    public void setEmpCode(String empCode) { this.empCode = empCode; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public Long getDepartmentId() { return departmentId; }
    public void setDepartmentId(Long departmentId) { this.departmentId = departmentId; }

    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }

    public Long getShiftId() { return shiftId; }
    public void setShiftId(Long shiftId) { this.shiftId = shiftId; }

    public String getShiftName() { return shiftName; }
    public void setShiftName(String shiftName) { this.shiftName = shiftName; }

    public boolean isFaceEnrolled() { return faceEnrolled; }
    public void setFaceEnrolled(boolean faceEnrolled) { this.faceEnrolled = faceEnrolled; }

    public String getEmployeeStatus() { return employeeStatus; }
    public void setEmployeeStatus(String employeeStatus) { this.employeeStatus = employeeStatus; }
}
