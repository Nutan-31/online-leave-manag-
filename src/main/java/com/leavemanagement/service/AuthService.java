package com.leavemanagement.service;

import com.leavemanagement.dto.LoginRequest;
import com.leavemanagement.dto.LoginResponse;
import com.leavemanagement.entity.AccountStatus;
import com.leavemanagement.entity.UserAccount;
import com.leavemanagement.exception.AuthenticationFailedException;
import com.leavemanagement.exception.NotAuthorizedException;
import com.leavemanagement.repository.UserAccountRepository;
import com.leavemanagement.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        // Same message for "unknown user" and "wrong password" so nobody can probe which usernames exist
        UserAccount account = userAccountRepository.findByUsernameIgnoreCase(request.username().trim())
                .orElseThrow(() -> new AuthenticationFailedException("Invalid username or password"));

        if (!passwordEncoder.matches(request.password(), account.getPasswordHash())) {
            throw new AuthenticationFailedException("Invalid username or password");
        }

        // Rule: inactive accounts cannot be used
        if (account.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new NotAuthorizedException("This account is inactive");
        }

        return new LoginResponse(
                jwtService.createToken(account),
                "Bearer",
                jwtService.getExpirySeconds(),
                account.getAccountId(),
                account.getUsername(),
                account.getRole(),
                account.getEmployee() == null ? null : account.getEmployee().getEmpId());
    }
}
