package com.eventsync.dto.comment;

import com.eventsync.dto.user.UserResponse;
import com.eventsync.model.Comment;

import java.time.LocalDateTime;

public record CommentResponse(
        Long id,
        Long eventId,
        Long taskId,
        Long parentId,
        String content,
        UserResponse author,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static CommentResponse from(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getEvent().getId(),
                comment.getTask() == null ? null : comment.getTask().getId(),
                comment.getParent() == null ? null : comment.getParent().getId(),
                comment.getContent(),
                UserResponse.from(comment.getAuthor()),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }
}
