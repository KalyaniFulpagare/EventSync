package com.eventsync.dto.event;

import com.eventsync.dto.user.UserResponse;
import com.eventsync.model.Event;
import com.eventsync.model.MemberRole;
import com.eventsync.model.MemberStatus;

import java.time.LocalDateTime;

public record EventSummaryResponse(
        Long id,
        String title,
        String description,
        String location,
        LocalDateTime startAt,
        LocalDateTime endAt,
        String status,
        UserResponse owner,
        String currentUserRole,
        String membershipStatus,
        long memberCount,
        long taskCount
) {
    public static EventSummaryResponse from(
            Event event,
            MemberRole currentUserRole,
            MemberStatus membershipStatus,
            long memberCount,
            long taskCount
    ) {
        return new EventSummaryResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getLocation(),
                event.getStartAt(),
                event.getEndAt(),
                event.getStatus().name(),
                UserResponse.from(event.getOwner()),
                currentUserRole == null ? null : currentUserRole.name(),
                membershipStatus == null ? null : membershipStatus.name(),
                memberCount,
                taskCount
        );
    }
}
