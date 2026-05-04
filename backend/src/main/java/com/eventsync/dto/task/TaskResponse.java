package com.eventsync.dto.task;

import com.eventsync.dto.user.UserResponse;
import com.eventsync.model.Task;

import java.time.LocalDateTime;

public record TaskResponse(
        Long id,
        Long eventId,
        String eventTitle,
        String title,
        String description,
        String status,
        String priority,
        LocalDateTime dueAt,
        UserResponse assignee,
        UserResponse creator,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static TaskResponse from(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getEvent().getId(),
                task.getEvent().getTitle(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus().name(),
                task.getPriority().name(),
                task.getDueAt(),
                task.getAssignee() == null ? null : UserResponse.from(task.getAssignee()),
                UserResponse.from(task.getCreator()),
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
