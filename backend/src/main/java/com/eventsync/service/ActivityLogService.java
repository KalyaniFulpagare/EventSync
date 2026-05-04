package com.eventsync.service;

import com.eventsync.dto.activity.ActivityLogResponse;
import com.eventsync.model.ActivityLog;
import com.eventsync.model.Event;
import com.eventsync.model.User;
import com.eventsync.repo.ActivityLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ActivityLogService {
    private final ActivityLogRepository activityLogRepository;
    private final PermissionService permissionService;

    public ActivityLogService(ActivityLogRepository activityLogRepository, PermissionService permissionService) {
        this.activityLogRepository = activityLogRepository;
        this.permissionService = permissionService;
    }

    @Transactional
    public void log(Event event, User actor, String action, String entityType, Long entityId, String details) {
        ActivityLog log = new ActivityLog();
        log.setEvent(event);
        log.setActor(actor);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDetails(details);
        activityLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<ActivityLogResponse> listForEvent(Long eventId, Long currentUserId) {
        permissionService.requireAcceptedMembership(eventId, currentUserId);
        return activityLogRepository.findByEventIdOrderByCreatedAtDesc(eventId).stream()
                .map(ActivityLogResponse::from)
                .toList();
    }
}
