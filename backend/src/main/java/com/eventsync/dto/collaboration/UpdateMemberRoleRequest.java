package com.eventsync.dto.collaboration;

import com.eventsync.model.MemberRole;
import jakarta.validation.constraints.NotNull;

public record UpdateMemberRoleRequest(
        @NotNull(message = "Role is required")
        MemberRole role
) {
}
