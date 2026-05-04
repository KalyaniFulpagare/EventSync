package com.eventsync.controller;

import com.eventsync.dto.comment.CommentRequest;
import com.eventsync.service.CommentService;
import com.eventsync.service.CurrentUserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class CommentController {
    private final CommentService commentService;
    private final CurrentUserService currentUserService;

    public CommentController(CommentService commentService, CurrentUserService currentUserService) {
        this.commentService = commentService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/events/{eventId}/comments")
    public Object listComments(@PathVariable Long eventId) {
        return commentService.listComments(currentUserService.getCurrentUserId(), eventId);
    }

    @PostMapping("/events/{eventId}/comments")
    public Object addComment(@PathVariable Long eventId, @Valid @RequestBody CommentRequest request) {
        return commentService.addComment(currentUserService.getCurrentUserId(), eventId, request);
    }

    @PutMapping("/comments/{commentId}")
    public Object updateComment(@PathVariable Long commentId, @Valid @RequestBody CommentRequest request) {
        return commentService.updateComment(currentUserService.getCurrentUserId(), commentId, request);
    }

    @DeleteMapping("/comments/{commentId}")
    public Object deleteComment(@PathVariable Long commentId) {
        commentService.deleteComment(currentUserService.getCurrentUserId(), commentId);
        return Map.of("message", "Comment deleted");
    }
}
