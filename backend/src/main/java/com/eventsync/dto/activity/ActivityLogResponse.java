package com.eventsync.dto.activity;

import com.eventsync.model.ActivityLog;

import java.time.LocalDateTime;

public record ActivityLogResponse(
        Long id,
        String actorUsername,
        String action,
        String entityType,
        Long entityId,
        String details,
        LocalDateTime createdAt
) {
    public static ActivityLogResponse from(ActivityLog log) {
        return new ActivityLogResponse(
                log.getId(),
                log.getActor() == null ? "system" : log.getActor().getUsername(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDetails(),
                log.getCreatedAt()
        );
    }
}
