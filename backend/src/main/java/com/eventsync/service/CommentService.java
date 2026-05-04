package com.eventsync.service;

import com.eventsync.dto.comment.CommentRequest;
import com.eventsync.dto.comment.CommentResponse;
import com.eventsync.exception.ApiException;
import com.eventsync.model.Comment;
import com.eventsync.model.EventMember;
import com.eventsync.model.MemberRole;
import com.eventsync.model.Task;
import com.eventsync.repo.CommentRepository;
import com.eventsync.repo.TaskRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CommentService {
    private final CommentRepository commentRepository;
    private final TaskRepository taskRepository;
    private final PermissionService permissionService;
    private final ActivityLogService activityLogService;

    public CommentService(
            CommentRepository commentRepository,
            TaskRepository taskRepository,
            PermissionService permissionService,
            ActivityLogService activityLogService
    ) {
        this.commentRepository = commentRepository;
        this.taskRepository = taskRepository;
        this.permissionService = permissionService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> listComments(Long currentUserId, Long eventId) {
        permissionService.requireAcceptedMembership(eventId, currentUserId);
        return commentRepository.findByEventIdOrderByCreatedAtAsc(eventId).stream()
                .map(CommentResponse::from)
                .toList();
    }

    @Transactional
    public CommentResponse addComment(Long currentUserId, Long eventId, CommentRequest request) {
        EventMember member = permissionService.requireAcceptedMembership(eventId, currentUserId);
        Comment comment = new Comment();
        comment.setEvent(member.getEvent());
        comment.setAuthor(member.getUser());
        comment.setContent(request.content().trim());
        comment.setTask(resolveTask(eventId, request.taskId()));
        comment.setParent(resolveParent(eventId, request.parentId()));

        Comment saved = commentRepository.save(comment);
        activityLogService.log(saved.getEvent(), member.getUser(), "COMMENT_ADDED", "COMMENT", saved.getId(), "Added a comment");
        return CommentResponse.from(saved);
    }

    @Transactional
    public CommentResponse updateComment(Long currentUserId, Long commentId, CommentRequest request) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Comment not found"));
        EventMember member = permissionService.requireAcceptedMembership(comment.getEvent().getId(), currentUserId);

        boolean canEdit = comment.getAuthor().getId().equals(currentUserId) || member.getRole() == MemberRole.ADMIN;
        if (!canEdit) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot edit this comment");
        }

        comment.setContent(request.content().trim());
        Comment saved = commentRepository.save(comment);
        activityLogService.log(saved.getEvent(), member.getUser(), "COMMENT_UPDATED", "COMMENT", saved.getId(), "Updated a comment");
        return CommentResponse.from(saved);
    }

    @Transactional
    public void deleteComment(Long currentUserId, Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Comment not found"));
        EventMember member = permissionService.requireAcceptedMembership(comment.getEvent().getId(), currentUserId);

        boolean canDelete = comment.getAuthor().getId().equals(currentUserId) || member.getRole() == MemberRole.ADMIN;
        if (!canDelete) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot delete this comment");
        }

        activityLogService.log(comment.getEvent(), member.getUser(), "COMMENT_DELETED", "COMMENT", comment.getId(), "Deleted a comment");
        commentRepository.delete(comment);
    }

    private Task resolveTask(Long eventId, Long taskId) {
        if (taskId == null) {
            return null;
        }
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        if (!task.getEvent().getId().equals(eventId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Task does not belong to this event");
        }
        return task;
    }

    private Comment resolveParent(Long eventId, Long parentId) {
        if (parentId == null) {
            return null;
        }
        Comment parent = commentRepository.findById(parentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Parent comment not found"));
        if (!parent.getEvent().getId().equals(eventId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Parent comment does not belong to this event");
        }
        return parent;
    }
}
