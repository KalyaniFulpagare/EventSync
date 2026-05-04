package com.eventsync.dto.event;

import com.eventsync.model.EventStatus;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record EventRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 150, message = "Title is too long")
        String title,
        @Size(max = 3000, message = "Description is too long")
        String description,
        @Size(max = 200, message = "Location is too long")
        String location,
        @NotNull(message = "Start time is required")
        LocalDateTime startAt,
        @NotNull(message = "End time is required")
        LocalDateTime endAt,
        EventStatus status
) {
}
