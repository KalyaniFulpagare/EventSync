package com.eventsync.controller;

import com.eventsync.dto.event.EventRequest;
import com.eventsync.service.CurrentUserService;
import com.eventsync.service.EventService;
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

@RestController
@RequestMapping("/api/events")
public class EventController {
    private final EventService eventService;
    private final CurrentUserService currentUserService;

    public EventController(EventService eventService, CurrentUserService currentUserService) {
        this.eventService = eventService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public Object listEvents(@RequestParam(name = "search", required = false) String search) {
        return eventService.listEvents(currentUserService.getCurrentUserId(), search);
    }

    @GetMapping("/invitations")
    public Object listInvitations() {
        return eventService.listPendingInvitations(currentUserService.getCurrentUserId());
    }

    @PostMapping
    public Object createEvent(@Valid @RequestBody EventRequest request) {
        return eventService.createEvent(currentUserService.getCurrentUserId(), request);
    }

    @GetMapping("/{eventId}")
    public Object getEvent(@PathVariable Long eventId) {
        return eventService.getEvent(currentUserService.getCurrentUserId(), eventId);
    }

    @PutMapping("/{eventId}")
    public Object updateEvent(@PathVariable Long eventId, @Valid @RequestBody EventRequest request) {
        return eventService.updateEvent(currentUserService.getCurrentUserId(), eventId, request);
    }

    @DeleteMapping("/{eventId}")
    public Object deleteEvent(@PathVariable Long eventId) {
        eventService.deleteEvent(currentUserService.getCurrentUserId(), eventId);
        return java.util.Map.of("message", "Event deleted");
    }
}
