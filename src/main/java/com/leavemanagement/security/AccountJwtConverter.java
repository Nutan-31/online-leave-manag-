package com.leavemanagement.security;

import com.leavemanagement.entity.AccountStatus;
import com.leavemanagement.entity.UserAccount;
import com.leavemanagement.repository.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Runs on EVERY request after the token signature/expiry were verified.
 * It looks the account up in the database, so:
 *   - a deactivated account stops working immediately (even with a still-valid token)
 *   - the role always comes from the database
 */
@Component
@RequiredArgsConstructor
public class AccountJwtConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserAccountRepository userAccountRepository;

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Number accountId = jwt.getClaim("accountId");
        if (accountId == null) {
            throw new BadCredentialsException("Invalid token");
        }

        UserAccount account = userAccountRepository.findById(accountId.longValue())
                .orElseThrow(() -> new BadCredentialsException("Account no longer exists"));

        if (account.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BadCredentialsException("Account is inactive");
        }

        return new JwtAuthenticationToken(
                jwt,
                List.of(new SimpleGrantedAuthority("ROLE_" + account.getRole().name())),
                account.getUsername());
    }
}
