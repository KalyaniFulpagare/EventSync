package com.eventsync.dto.collaboration;

import com.eventsync.dto.user.UserResponse;
import com.eventsync.model.EventMember;

import java.time.LocalDateTime;

public record MemberResponse(
        Long id,
        Long eventId,
        String eventTitle,
        UserResponse user,
        String role,
        String status,
        String invitedByUsername,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static MemberResponse from(EventMember member) {
        return new MemberResponse(
                member.getId(),
                member.getEvent().getId(),
                member.getEvent().getTitle(),
                UserResponse.from(member.getUser()),
                member.getRole().name(),
                member.getStatus().name(),
                member.getInvitedBy() == null ? null : member.getInvitedBy().getUsername(),
                member.getCreatedAt(),
                member.getUpdatedAt()
        );
    }
}
