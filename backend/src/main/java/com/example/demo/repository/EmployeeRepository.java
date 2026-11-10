package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.demo.model.Employee;
import com.example.demo.model.EmployeeStatus;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    // Preserved exact signature from original repository
    Employee findByEmpCode(String empCode);

    Optional<Employee> findOptionalByEmpCode(String empCode);

    Optional<Employee> findByUserUsername(String username);

    Optional<Employee> findByUserId(Long userId);

    Optional<Employee> findByEmail(String email);

    boolean existsByEmpCode(String empCode);

    boolean existsByEmail(String email);

    List<Employee> findByStatus(EmployeeStatus status);

    List<Employee> findByDepartmentRefId(Long departmentId);

    long countByStatus(EmployeeStatus status);

    @Query("SELECT e FROM Employee e LEFT JOIN e.departmentRef d WHERE " +
           "(:keyword IS NULL OR :keyword = '' OR " +
           "LOWER(COALESCE(e.name, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(e.firstName, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(e.lastName, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(e.empCode, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(e.email, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(e.designation, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) AND " +
           "(:department IS NULL OR :department = '' OR LOWER(COALESCE(e.department, '')) = LOWER(:department) OR (d IS NOT NULL AND LOWER(d.departmentName) = LOWER(:department))) AND " +
           "(:status IS NULL OR e.status = :status)")
    Page<Employee> searchEmployees(
            @Param("keyword") String keyword,
            @Param("department") String department,
            @Param("status") EmployeeStatus status,
            Pageable pageable);
}
