package com.eventsync.dto.comment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CommentRequest(
        @NotBlank(message = "Comment content is required")
        @Size(max = 2000, message = "Comment is too long")
        String content,
        Long taskId,
        Long parentId
) {
}
