package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.demo.model.ChangeRequestStatus;
import com.example.demo.model.ProfileChangeRequest;
import com.example.demo.model.Role;

@Repository
public interface ProfileChangeRequestRepository extends JpaRepository<ProfileChangeRequest, Long> {

    List<ProfileChangeRequest> findByRequestedByOrderByCreatedAtDesc(String requestedBy);

    List<ProfileChangeRequest> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);

    List<ProfileChangeRequest> findByTargetRoleOrderByCreatedAtDesc(Role targetRole);

    List<ProfileChangeRequest> findByTargetRoleAndStatusOrderByCreatedAtDesc(Role targetRole, ChangeRequestStatus status);

    List<ProfileChangeRequest> findAllByOrderByCreatedAtDesc();
}
