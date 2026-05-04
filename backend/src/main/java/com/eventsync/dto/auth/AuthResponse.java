package com.eventsync.dto.auth;

import com.eventsync.dto.user.UserResponse;

public record AuthResponse(
        String token,
        UserResponse user
) {
}
