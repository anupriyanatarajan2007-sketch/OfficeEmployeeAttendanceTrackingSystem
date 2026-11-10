package com.example.demo.service;

import java.util.List;

import com.example.demo.dto.ProfileChangeResponseDto;
import com.example.demo.dto.ProfileChangeSubmitRequest;

public interface ProfileChangeRequestService {

    ProfileChangeResponseDto submitRequest(String username, ProfileChangeSubmitRequest request);

    List<ProfileChangeResponseDto> getMyRequests(String username);

    List<ProfileChangeResponseDto> getReviewRequests(String reviewerUsername, String roleName);

    ProfileChangeResponseDto approveRequest(Long id, String reviewerUsername, String roleName);

    ProfileChangeResponseDto rejectRequest(Long id, String reviewerUsername, String roleName, String rejectionReason);
}
