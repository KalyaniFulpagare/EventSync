package com.eventsync.dto.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserProfileUpdateRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 120, message = "Full name is too long")
        String fullName,
        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email,
        @Size(max = 500, message = "Bio is too long")
        String bio,
        @Size(max = 300, message = "Profile picture URL is too long")
        String profilePictureUrl
) {
}
