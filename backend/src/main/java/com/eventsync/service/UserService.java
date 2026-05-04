package com.eventsync.service;

import com.eventsync.dto.user.PasswordChangeRequest;
import com.eventsync.dto.user.UserProfileUpdateRequest;
import com.eventsync.dto.user.UserResponse;
import com.eventsync.exception.ApiException;
import com.eventsync.model.User;
import com.eventsync.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PermissionService permissionService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, PermissionService permissionService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.permissionService = permissionService;
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long currentUserId) {
        return UserResponse.from(permissionService.requireUser(currentUserId));
    }

    @Transactional
    public UserResponse updateProfile(Long currentUserId, UserProfileUpdateRequest request) {
        User user = permissionService.requireUser(currentUserId);
        String newEmail = request.email().trim().toLowerCase();

        userRepository.findByEmailIgnoreCase(newEmail)
                .filter(existing -> !existing.getId().equals(user.getId()))
                .ifPresent(existing -> {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Email already exists");
                });

        user.setFullName(request.fullName().trim());
        user.setEmail(newEmail);
        user.setBio(request.bio() == null ? null : request.bio().trim());
        user.setProfilePictureUrl(request.profilePictureUrl() == null ? null : request.profilePictureUrl().trim());
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long currentUserId, PasswordChangeRequest request) {
        User user = permissionService.requireUser(currentUserId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> searchUsers(String query) {
        String search = query == null ? "" : query.trim();
        if (search.isBlank()) {
            return List.of();
        }
        return userRepository.searchActiveUsers(search).stream()
                .limit(10)
                .map(UserResponse::from)
                .toList();
    }
}
