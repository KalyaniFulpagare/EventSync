package com.eventsync.service;

import com.eventsync.dto.collaboration.MemberResponse;
import com.eventsync.dto.event.EventDetailResponse;
import com.eventsync.dto.event.EventRequest;
import com.eventsync.dto.event.EventSummaryResponse;
import com.eventsync.model.Event;
import com.eventsync.model.EventMember;
import com.eventsync.model.EventStatus;
import com.eventsync.model.MemberRole;
import com.eventsync.model.MemberStatus;
import com.eventsync.model.User;
import com.eventsync.repo.EventMemberRepository;
import com.eventsync.repo.EventRepository;
import com.eventsync.repo.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
public class EventService {
    private final EventRepository eventRepository;
    private final EventMemberRepository eventMemberRepository;
    private final TaskRepository taskRepository;
    private final PermissionService permissionService;
    private final ActivityLogService activityLogService;

    public EventService(
            EventRepository eventRepository,
            EventMemberRepository eventMemberRepository,
            TaskRepository taskRepository,
            PermissionService permissionService,
            ActivityLogService activityLogService
    ) {
        this.eventRepository = eventRepository;
        this.eventMemberRepository = eventMemberRepository;
        this.taskRepository = taskRepository;
        this.permissionService = permissionService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<EventSummaryResponse> listEvents(Long currentUserId, String search) {
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase();
        return eventMemberRepository.findAcceptedEventsForUser(currentUserId).stream()
                .filter(event -> normalizedSearch.isBlank()
                        || event.getTitle().toLowerCase().contains(normalizedSearch)
                        || (event.getLocation() != null && event.getLocation().toLowerCase().contains(normalizedSearch)))
                .sorted(Comparator.comparing(Event::getStartAt))
                .map(event -> {
                    EventMember member = eventMemberRepository.findByEventIdAndUserId(event.getId(), currentUserId).orElseThrow();
                    return EventSummaryResponse.from(
                            event,
                            member.getRole(),
                            member.getStatus(),
                            eventMemberRepository.countByEventIdAndStatus(event.getId(), MemberStatus.ACCEPTED),
                            taskRepository.countByEventId(event.getId())
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> listPendingInvitations(Long currentUserId) {
        return eventMemberRepository.findByUserIdAndStatusOrderByCreatedAtDesc(currentUserId, MemberStatus.INVITED).stream()
                .map(MemberResponse::from)
                .toList();
    }

    @Transactional
    public EventDetailResponse createEvent(Long currentUserId, EventRequest request) {
        validateTimeline(request.startAt(), request.endAt());

        User owner = permissionService.requireUser(currentUserId);
        Event event = new Event();
        event.setTitle(request.title().trim());
        event.setDescription(trimToNull(request.description()));
        event.setLocation(trimToNull(request.location()));
        event.setStartAt(request.startAt());
        event.setEndAt(request.endAt());
        event.setStatus(request.status() == null ? EventStatus.PLANNED : request.status());
        event.setOwner(owner);

        Event saved = eventRepository.save(event);

        EventMember membership = new EventMember();
        membership.setEvent(saved);
        membership.setUser(owner);
        membership.setRole(MemberRole.ADMIN);
        membership.setStatus(MemberStatus.ACCEPTED);
        membership.setInvitedBy(owner);
        eventMemberRepository.save(membership);

        activityLogService.log(saved, owner, "EVENT_CREATED", "EVENT", saved.getId(), "Created event " + saved.getTitle());
        return EventDetailResponse.from(saved, MemberRole.ADMIN, MemberStatus.ACCEPTED, 1, 0);
    }

    @Transactional(readOnly = true)
    public EventDetailResponse getEvent(Long currentUserId, Long eventId) {
        EventMember member = permissionService.requireAcceptedMembership(eventId, currentUserId);
        Event event = member.getEvent();
        return EventDetailResponse.from(
                event,
                member.getRole(),
                member.getStatus(),
                eventMemberRepository.countByEventIdAndStatus(eventId, MemberStatus.ACCEPTED),
                taskRepository.countByEventId(eventId)
        );
    }

    @Transactional
    public EventDetailResponse updateEvent(Long currentUserId, Long eventId, EventRequest request) {
        EventMember member = permissionService.requireManageAccess(eventId, currentUserId);
        validateTimeline(request.startAt(), request.endAt());

        Event event = member.getEvent();
        event.setTitle(request.title().trim());
        event.setDescription(trimToNull(request.description()));
        event.setLocation(trimToNull(request.location()));
        event.setStartAt(request.startAt());
        event.setEndAt(request.endAt());
        event.setStatus(request.status() == null ? event.getStatus() : request.status());

        Event saved = eventRepository.save(event);
        activityLogService.log(saved, member.getUser(), "EVENT_UPDATED", "EVENT", saved.getId(), "Updated event " + saved.getTitle());
        return EventDetailResponse.from(
                saved,
                member.getRole(),
                member.getStatus(),
                eventMemberRepository.countByEventIdAndStatus(eventId, MemberStatus.ACCEPTED),
                taskRepository.countByEventId(eventId)
        );
    }

    @Transactional
    public void deleteEvent(Long currentUserId, Long eventId) {
        EventMember member = permissionService.requireAdminAccess(eventId, currentUserId);
        Event event = member.getEvent();
        activityLogService.log(event, member.getUser(), "EVENT_DELETED", "EVENT", event.getId(), "Deleted event " + event.getTitle());
        eventRepository.delete(event);
    }

    private void validateTimeline(java.time.LocalDateTime startAt, java.time.LocalDateTime endAt) {
        if (endAt.isBefore(startAt) || endAt.isEqual(startAt)) {
            throw new com.eventsync.exception.ApiException(org.springframework.http.HttpStatus.BAD_REQUEST, "Event end time must be after start time");
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
