package com.example.demo.service;

import java.util.List;

import com.example.demo.dto.UserCreateRequest;
import com.example.demo.dto.UserResponseDto;
import com.example.demo.dto.UserUpdateRequest;
import com.example.demo.model.Role;

public interface UserService {
    List<UserResponseDto> getUsersByRole(Role role);
    UserResponseDto createUser(Role role, UserCreateRequest request, String actorUsername);
    UserResponseDto updateUser(Long id, Role role, UserUpdateRequest request, String actorUsername);
    UserResponseDto activateUser(Long id, Role role, String actorUsername);
    UserResponseDto deactivateUser(Long id, Role role, String actorUsername);
}
