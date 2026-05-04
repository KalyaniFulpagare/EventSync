package com.eventsync.dto.task;

import com.eventsync.model.TaskPriority;
import com.eventsync.model.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record TaskRequest(
        @Size(max = 150, message = "Task title is too long")
        String title,
        @Size(max = 2000, message = "Task description is too long")
        String description,
        TaskStatus status,
        TaskPriority priority,
        LocalDateTime dueAt,
        Long assigneeId
) {
}
