package com.eventsync.dto.collaboration;

import com.eventsync.model.MemberRole;
import jakarta.validation.constraints.NotBlank;

public record InviteRequest(
        @NotBlank(message = "Username or email is required")
        String username,
        MemberRole role
) {
}
