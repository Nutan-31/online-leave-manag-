package com.leavemanagement.dto;

import com.leavemanagement.entity.Role;

public record CurrentUserResponse(
        Long accountId,
        String username,
        Role role,
        Long employeeId
) {
}
