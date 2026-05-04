package com.eventsync.service;

import com.eventsync.dto.task.TaskRequest;
import com.eventsync.dto.task.TaskResponse;
import com.eventsync.exception.ApiException;
import com.eventsync.model.EventMember;
import com.eventsync.model.MemberRole;
import com.eventsync.model.MemberStatus;
import com.eventsync.model.Task;
import com.eventsync.model.TaskPriority;
import com.eventsync.model.TaskStatus;
import com.eventsync.model.User;
import com.eventsync.repo.EventMemberRepository;
import com.eventsync.repo.TaskRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TaskService {
    private final TaskRepository taskRepository;
    private final EventMemberRepository eventMemberRepository;
    private final PermissionService permissionService;
    private final ActivityLogService activityLogService;

    public TaskService(
            TaskRepository taskRepository,
            EventMemberRepository eventMemberRepository,
            PermissionService permissionService,
            ActivityLogService activityLogService
    ) {
        this.taskRepository = taskRepository;
        this.eventMemberRepository = eventMemberRepository;
        this.permissionService = permissionService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listEventTasks(Long currentUserId, Long eventId) {
        permissionService.requireAcceptedMembership(eventId, currentUserId);
        return taskRepository.findByEventIdOrderByDueAtAscIdAsc(eventId).stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listMyTasks(Long currentUserId, String status, Long eventId) {
        return taskRepository.findByAssigneeIdOrderByDueAtAscIdAsc(currentUserId).stream()
                .filter(task -> eventId == null || task.getEvent().getId().equals(eventId))
                .filter(task -> status == null || status.isBlank() || task.getStatus().name().equalsIgnoreCase(status))
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional
    public TaskResponse createTask(Long currentUserId, Long eventId, TaskRequest request) {
        EventMember member = permissionService.requireManageAccess(eventId, currentUserId);
        if (request.title() == null || request.title().trim().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Task title is required");
        }
        Task task = new Task();
        task.setEvent(member.getEvent());
        task.setCreator(member.getUser());
        task.setTitle(request.title().trim());
        task.setDescription(trimToNull(request.description()));
        task.setStatus(request.status() == null ? TaskStatus.TODO : request.status());
        task.setPriority(request.priority() == null ? TaskPriority.MEDIUM : request.priority());
        task.setDueAt(request.dueAt());
        task.setAssignee(resolveAssignee(eventId, request.assigneeId()));

        Task saved = taskRepository.save(task);
        activityLogService.log(saved.getEvent(), member.getUser(), "TASK_CREATED", "TASK", saved.getId(), "Created task " + saved.getTitle());
        return TaskResponse.from(saved);
    }

    @Transactional
    public TaskResponse updateTask(Long currentUserId, Long taskId, TaskRequest request) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));

        EventMember member = permissionService.requireAcceptedMembership(task.getEvent().getId(), currentUserId);
        boolean isManager = member.getRole() == MemberRole.ADMIN || member.getRole() == MemberRole.EDITOR;
        boolean isAssignee = task.getAssignee() != null && task.getAssignee().getId().equals(currentUserId);

        if (!isManager && !isAssignee) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot update this task");
        }

        if (!isManager) {
            boolean onlyStatusChanged = request.status() != null
                    && sameText(task.getTitle(), request.title())
                    && sameText(task.getDescription(), request.description())
                    && sameNullableId(task.getAssignee() == null ? null : task.getAssignee().getId(), request.assigneeId())
                    && sameNullableText(task.getPriority() == null ? null : task.getPriority().name(), request.priority() == null ? null : request.priority().name())
                    && sameNullableText(task.getDueAt() == null ? null : task.getDueAt().toString(), request.dueAt() == null ? null : request.dueAt().toString());
            if (!onlyStatusChanged) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Assigned users can only update task status");
            }
            task.setStatus(request.status());
        } else {
            if (request.title() == null || request.title().trim().isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Task title is required");
            }
            task.setTitle(request.title().trim());
            task.setDescription(trimToNull(request.description()));
            task.setStatus(request.status() == null ? task.getStatus() : request.status());
            task.setPriority(request.priority() == null ? task.getPriority() : request.priority());
            task.setDueAt(request.dueAt());
            task.setAssignee(resolveAssignee(task.getEvent().getId(), request.assigneeId()));
        }

        Task saved = taskRepository.save(task);
        activityLogService.log(saved.getEvent(), member.getUser(), "TASK_UPDATED", "TASK", saved.getId(), "Updated task " + saved.getTitle());
        return TaskResponse.from(saved);
    }

    @Transactional
    public void deleteTask(Long currentUserId, Long taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        EventMember member = permissionService.requireManageAccess(task.getEvent().getId(), currentUserId);
        activityLogService.log(task.getEvent(), member.getUser(), "TASK_DELETED", "TASK", task.getId(), "Deleted task " + task.getTitle());
        taskRepository.delete(task);
    }

    private User resolveAssignee(Long eventId, Long assigneeId) {
        if (assigneeId == null) {
            return null;
        }
        if (!eventMemberRepository.existsByEventIdAndUserIdAndStatus(eventId, assigneeId, MemberStatus.ACCEPTED)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Assignee must be an accepted event member");
        }
        return permissionService.requireUser(assigneeId);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private boolean sameText(String existing, String incoming) {
        return existing != null && existing.equals(incoming);
    }

    private boolean sameNullableText(String existing, String incoming) {
        return existing == null ? incoming == null : existing.equals(incoming);
    }

    private boolean sameNullableId(Long existing, Long incoming) {
        return existing == null ? incoming == null : existing.equals(incoming);
    }
}
