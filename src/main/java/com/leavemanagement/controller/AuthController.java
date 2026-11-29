package com.leavemanagement.controller;

import com.leavemanagement.dto.CurrentUserResponse;
import com.leavemanagement.dto.LoginRequest;
import com.leavemanagement.dto.LoginResponse;
import com.leavemanagement.security.CurrentUser;
import com.leavemanagement.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // Public. Returns the token to send as:  Authorization: Bearer <token>
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    // Who am I? (needs a token)
    @GetMapping("/me")
    public CurrentUserResponse me(@AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        return new CurrentUserResponse(user.accountId(), jwt.getSubject(), user.role(), user.empId());
    }
}
