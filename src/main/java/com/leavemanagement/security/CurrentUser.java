package com.leavemanagement.security;

import com.leavemanagement.entity.Role;
import com.leavemanagement.exception.NotAuthorizedException;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * "Who is calling?" - read from the JWT token of the current request.
 * empId is null for an ADMIN account that has no employee record.
 */
public record CurrentUser(Long accountId, Long empId, Role role) {

    public static CurrentUser from(Jwt jwt) {
        Number account = jwt.getClaim("accountId");
        Number employee = jwt.getClaim("empId");
        String role = jwt.getClaimAsString("role");
        return new CurrentUser(
                account == null ? null : account.longValue(),
                employee == null ? null : employee.longValue(),
                Role.valueOf(role));
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    /** For actions that need an employee identity (apply for leave, approve leave...). */
    public Long requireEmployeeId() {
        if (empId == null) {
            throw new NotAuthorizedException("Your account is not linked to an employee record, so you cannot do this");
        }
        return empId;
    }
}
