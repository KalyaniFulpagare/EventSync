package com.eventsync.controller;

import com.eventsync.dto.collaboration.InvitationDecisionRequest;
import com.eventsync.dto.collaboration.InviteRequest;
import com.eventsync.dto.collaboration.UpdateMemberRoleRequest;
import com.eventsync.service.CollaborationService;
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
@RequestMapping("/api/events/{eventId}/members")
public class CollaborationController {
    private final CollaborationService collaborationService;
    private final CurrentUserService currentUserService;

    public CollaborationController(CollaborationService collaborationService, CurrentUserService currentUserService) {
        this.collaborationService = collaborationService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public Object listMembers(@PathVariable Long eventId) {
        return collaborationService.listMembers(currentUserService.getCurrentUserId(), eventId);
    }

    @PostMapping("/invite")
    public Object invite(@PathVariable Long eventId, @Valid @RequestBody InviteRequest request) {
        return collaborationService.inviteMember(currentUserService.getCurrentUserId(), eventId, request);
    }

    @PostMapping("/respond")
    public Object respond(@PathVariable Long eventId, @Valid @RequestBody InvitationDecisionRequest request) {
        return collaborationService.respondToInvitation(currentUserService.getCurrentUserId(), eventId, request);
    }

    @PutMapping("/{memberId}/role")
    public Object updateRole(
            @PathVariable Long eventId,
            @PathVariable Long memberId,
            @Valid @RequestBody UpdateMemberRoleRequest request
    ) {
        return collaborationService.updateMemberRole(currentUserService.getCurrentUserId(), eventId, memberId, request);
    }

    @DeleteMapping("/{memberId}")
    public Object removeMember(@PathVariable Long eventId, @PathVariable Long memberId) {
        collaborationService.removeMember(currentUserService.getCurrentUserId(), eventId, memberId);
        return Map.of("message", "Member removed");
    }
}
