package com.eventsync.dto.user;

import com.eventsync.model.User;

import java.util.Set;

public record UserResponse(
        Long id,
        String username,
        String email,
        String fullName,
        String bio,
        String profilePictureUrl,
        boolean active,
        Set<String> roles
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getBio(),
                user.getProfilePictureUrl(),
                user.isActive(),
                user.getRoles().stream().map(Enum::name).collect(java.util.stream.Collectors.toSet())
        );
    }
}
