package com.eventsync.service;

import com.eventsync.dto.collaboration.InvitationDecisionRequest;
import com.eventsync.dto.collaboration.InviteRequest;
import com.eventsync.dto.collaboration.MemberResponse;
import com.eventsync.dto.collaboration.UpdateMemberRoleRequest;
import com.eventsync.exception.ApiException;
import com.eventsync.model.EventMember;
import com.eventsync.model.MemberRole;
import com.eventsync.model.MemberStatus;
import com.eventsync.model.User;
import com.eventsync.repo.EventMemberRepository;
import com.eventsync.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CollaborationService {
    private final EventMemberRepository eventMemberRepository;
    private final UserRepository userRepository;
    private final PermissionService permissionService;
    private final ActivityLogService activityLogService;

    public CollaborationService(
            EventMemberRepository eventMemberRepository,
            UserRepository userRepository,
            PermissionService permissionService,
            ActivityLogService activityLogService
    ) {
        this.eventMemberRepository = eventMemberRepository;
        this.userRepository = userRepository;
        this.permissionService = permissionService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> listMembers(Long currentUserId, Long eventId) {
        permissionService.requireAcceptedMembership(eventId, currentUserId);
        return eventMemberRepository.findByEventIdOrderByCreatedAtAsc(eventId).stream()
                .map(MemberResponse::from)
                .toList();
    }

    @Transactional
    public MemberResponse inviteMember(Long currentUserId, Long eventId, InviteRequest request) {
        EventMember inviterMembership = permissionService.requireAdminAccess(eventId, currentUserId);
        User target = userRepository.findByUsernameIgnoreCase(request.username().trim())
                .or(() -> userRepository.findByEmailIgnoreCase(request.username().trim().toLowerCase()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        EventMember member = eventMemberRepository.findByEventIdAndUserId(eventId, target.getId())
                .orElseGet(() -> {
                    EventMember created = new EventMember();
                    created.setEvent(inviterMembership.getEvent());
                    created.setUser(target);
                    return created;
                });

        if (member.getId() != null && member.getStatus() == MemberStatus.ACCEPTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User is already a member of this event");
        }

        member.setRole(request.role() == null ? MemberRole.VIEWER : request.role());
        member.setStatus(MemberStatus.INVITED);
        member.setInvitedBy(inviterMembership.getUser());

        EventMember saved = eventMemberRepository.save(member);
        activityLogService.log(saved.getEvent(), inviterMembership.getUser(), "MEMBER_INVITED", "EVENT_MEMBER", saved.getId(), "Invited " + target.getUsername());
        return MemberResponse.from(saved);
    }

    @Transactional
    public MemberResponse respondToInvitation(Long currentUserId, Long eventId, InvitationDecisionRequest request) {
        EventMember member = permissionService.requireMembership(eventId, currentUserId);
        if (member.getStatus() != MemberStatus.INVITED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No pending invitation for this event");
        }

        MemberStatus newStatus = switch (request.decision().trim().toUpperCase()) {
            case "ACCEPT", "ACCEPTED" -> MemberStatus.ACCEPTED;
            case "REJECT", "REJECTED" -> MemberStatus.REJECTED;
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Decision must be ACCEPT or REJECT");
        };

        member.setStatus(newStatus);
        EventMember saved = eventMemberRepository.save(member);
        activityLogService.log(saved.getEvent(), saved.getUser(), "INVITATION_" + newStatus.name(), "EVENT_MEMBER", saved.getId(), saved.getUser().getUsername() + " " + newStatus.name().toLowerCase() + " invitation");
        return MemberResponse.from(saved);
    }

    @Transactional
    public MemberResponse updateMemberRole(Long currentUserId, Long eventId, Long memberId, UpdateMemberRoleRequest request) {
        EventMember admin = permissionService.requireAdminAccess(eventId, currentUserId);
        EventMember member = eventMemberRepository.findById(memberId)
                .filter(existing -> existing.getEvent().getId().equals(eventId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));

        if (member.getUser().getId().equals(member.getEvent().getOwner().getId()) && request.role() != MemberRole.ADMIN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The event owner must remain an admin");
        }

        member.setRole(request.role());
        EventMember saved = eventMemberRepository.save(member);
        activityLogService.log(saved.getEvent(), admin.getUser(), "MEMBER_ROLE_UPDATED", "EVENT_MEMBER", saved.getId(), "Updated role for " + saved.getUser().getUsername());
        return MemberResponse.from(saved);
    }

    @Transactional
    public void removeMember(Long currentUserId, Long eventId, Long memberId) {
        EventMember admin = permissionService.requireAdminAccess(eventId, currentUserId);
        EventMember member = eventMemberRepository.findById(memberId)
                .filter(existing -> existing.getEvent().getId().equals(eventId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));

        if (member.getUser().getId().equals(member.getEvent().getOwner().getId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The event owner cannot be removed");
        }

        member.setStatus(MemberStatus.LEFT);
        eventMemberRepository.save(member);
        activityLogService.log(member.getEvent(), admin.getUser(), "MEMBER_REMOVED", "EVENT_MEMBER", member.getId(), "Removed " + member.getUser().getUsername());
    }
}
