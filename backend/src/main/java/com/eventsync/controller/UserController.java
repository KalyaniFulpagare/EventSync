package com.eventsync.controller;

import com.eventsync.dto.user.PasswordChangeRequest;
import com.eventsync.dto.user.UserProfileUpdateRequest;
import com.eventsync.service.CurrentUserService;
import com.eventsync.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;
    private final CurrentUserService currentUserService;

    public UserController(UserService userService, CurrentUserService currentUserService) {
        this.userService = userService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/me")
    public Object me() {
        return userService.getCurrentUser(currentUserService.getCurrentUserId());
    }

    @PutMapping("/me")
    public Object updateProfile(@Valid @RequestBody UserProfileUpdateRequest request) {
        return userService.updateProfile(currentUserService.getCurrentUserId(), request);
    }

    @PostMapping("/me/password")
    public Object changePassword(@Valid @RequestBody PasswordChangeRequest request) {
        userService.changePassword(currentUserService.getCurrentUserId(), request);
        return Map.of("message", "Password updated");
    }

    @GetMapping("/search")
    public Object search(@RequestParam(name = "query") String query) {
        return userService.searchUsers(query);
    }
}
