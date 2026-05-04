package com.eventsync.controller;

import com.eventsync.dto.task.TaskRequest;
import com.eventsync.service.CurrentUserService;
import com.eventsync.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class TaskController {
    private final TaskService taskService;
    private final CurrentUserService currentUserService;

    public TaskController(TaskService taskService, CurrentUserService currentUserService) {
        this.taskService = taskService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/events/{eventId}/tasks")
    public Object listEventTasks(@PathVariable Long eventId) {
        return taskService.listEventTasks(currentUserService.getCurrentUserId(), eventId);
    }

    @PostMapping("/events/{eventId}/tasks")
    public Object createTask(@PathVariable Long eventId, @Valid @RequestBody TaskRequest request) {
        return taskService.createTask(currentUserService.getCurrentUserId(), eventId, request);
    }

    @PutMapping("/tasks/{taskId}")
    public Object updateTask(@PathVariable Long taskId, @Valid @RequestBody TaskRequest request) {
        return taskService.updateTask(currentUserService.getCurrentUserId(), taskId, request);
    }

    @DeleteMapping("/tasks/{taskId}")
    public Object deleteTask(@PathVariable Long taskId) {
        taskService.deleteTask(currentUserService.getCurrentUserId(), taskId);
        return Map.of("message", "Task deleted");
    }

    @GetMapping("/tasks/my")
    public Object myTasks(
            @RequestParam(name = "status", required = false) String status,
            @RequestParam(name = "eventId", required = false) Long eventId
    ) {
        return taskService.listMyTasks(currentUserService.getCurrentUserId(), status, eventId);
    }
}
