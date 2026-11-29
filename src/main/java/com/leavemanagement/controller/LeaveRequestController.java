package com.leavemanagement.controller;

import com.leavemanagement.dto.LeaveRequestCreateRequest;
import com.leavemanagement.dto.LeaveRequestResponse;
import com.leavemanagement.security.CurrentUser;
import com.leavemanagement.service.LeaveRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * "Who is calling" always comes from the login token (@AuthenticationPrincipal Jwt),
 * so there is no approverId parameter any more.
 */
@RestController
@RequestMapping("/api/leave-requests")
@RequiredArgsConstructor
public class LeaveRequestController {

    private final LeaveRequestService leaveRequestService;

    // ---------- apply (for yourself) ----------
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveRequestResponse apply(@Valid @RequestBody LeaveRequestCreateRequest request,
                                      @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.applyForLeave(request, CurrentUser.from(jwt));
    }

    // ---------- read ----------
    @GetMapping
    public List<LeaveRequestResponse> getAll() {              // ADMIN only (see SecurityConfig)
        return leaveRequestService.getAll();
    }

    @GetMapping("/{id}")
    public LeaveRequestResponse getById(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.getById(id, CurrentUser.from(jwt));
    }

    @GetMapping("/employee/{employeeId}")
    public List<LeaveRequestResponse> getByEmployee(@PathVariable Long employeeId, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.getByEmployee(employeeId, CurrentUser.from(jwt));
    }

    // Manager inbox: requests (and cancellation requests) from people who report to this manager
    @GetMapping("/manager/{managerId}/pending")
    public List<LeaveRequestResponse> getAwaitingDecision(@PathVariable Long managerId, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.getAwaitingDecision(managerId, CurrentUser.from(jwt));
    }

    // ---------- manager decisions (MANAGER / ADMIN role; must also be the reporting manager) ----------
    @PutMapping("/{id}/approve")
    public LeaveRequestResponse approve(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.approve(id, CurrentUser.from(jwt));
    }

    @PutMapping("/{id}/reject")
    public LeaveRequestResponse reject(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.reject(id, CurrentUser.from(jwt));
    }

    // ---------- cancellation (own requests only) ----------
    @PutMapping("/{id}/cancel")
    public LeaveRequestResponse cancelPending(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.cancelPending(id, CurrentUser.from(jwt));
    }

    @PutMapping("/{id}/request-cancellation")
    public LeaveRequestResponse requestCancellation(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.requestCancellation(id, CurrentUser.from(jwt));
    }

    @PutMapping("/{id}/approve-cancellation")
    public LeaveRequestResponse approveCancellation(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.approveCancellation(id, CurrentUser.from(jwt));
    }

    @PutMapping("/{id}/reject-cancellation")
    public LeaveRequestResponse rejectCancellation(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return leaveRequestService.rejectCancellation(id, CurrentUser.from(jwt));
    }
}
