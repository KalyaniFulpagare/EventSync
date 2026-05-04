package com.eventsync.service;

import com.eventsync.exception.ApiException;
import com.eventsync.model.Event;
import com.eventsync.model.EventMember;
import com.eventsync.model.MemberRole;
import com.eventsync.model.MemberStatus;
import com.eventsync.model.User;
import com.eventsync.repo.EventMemberRepository;
import com.eventsync.repo.EventRepository;
import com.eventsync.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class PermissionService {
    private final EventRepository eventRepository;
    private final EventMemberRepository eventMemberRepository;
    private final UserRepository userRepository;

    public PermissionService(
            EventRepository eventRepository,
            EventMemberRepository eventMemberRepository,
            UserRepository userRepository
    ) {
        this.eventRepository = eventRepository;
        this.eventMemberRepository = eventMemberRepository;
        this.userRepository = userRepository;
    }

    public User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }

    public Event requireEvent(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    public EventMember requireMembership(Long eventId, Long userId) {
        return eventMemberRepository.findByEventIdAndUserId(eventId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "You are not a member of this event"));
    }

    public EventMember requireAcceptedMembership(Long eventId, Long userId) {
        EventMember member = requireMembership(eventId, userId);
        if (member.getStatus() != MemberStatus.ACCEPTED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You need an accepted event membership");
        }
        return member;
    }

    public EventMember requireManageAccess(Long eventId, Long userId) {
        EventMember member = requireAcceptedMembership(eventId, userId);
        if (member.getRole() != MemberRole.ADMIN && member.getRole() != MemberRole.EDITOR) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Manage access required");
        }
        return member;
    }

    public EventMember requireAdminAccess(Long eventId, Long userId) {
        EventMember member = requireAcceptedMembership(eventId, userId);
        if (member.getRole() != MemberRole.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin access required");
        }
        return member;
    }
}
