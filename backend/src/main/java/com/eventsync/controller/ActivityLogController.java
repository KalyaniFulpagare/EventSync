package com.eventsync.controller;

import com.eventsync.service.ActivityLogService;
import com.eventsync.service.CurrentUserService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events/{eventId}/activity")
public class ActivityLogController {
    private final ActivityLogService activityLogService;
    private final CurrentUserService currentUserService;

    public ActivityLogController(ActivityLogService activityLogService, CurrentUserService currentUserService) {
        this.activityLogService = activityLogService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public Object listActivity(@PathVariable Long eventId) {
        return activityLogService.listForEvent(eventId, currentUserService.getCurrentUserId());
    }
}
