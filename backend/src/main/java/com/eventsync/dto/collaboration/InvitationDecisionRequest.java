package com.eventsync.dto.collaboration;

import jakarta.validation.constraints.NotBlank;

public record InvitationDecisionRequest(
        @NotBlank(message = "Decision is required")
        String decision
) {
}
