package com.leavemanagement.dto;

import com.leavemanagement.entity.Role;

public record LoginResponse(
        String token,
        String tokenType,
        long expiresInSeconds,
        Long accountId,
        String username,
        Role role,
        Long employeeId
) {
}
