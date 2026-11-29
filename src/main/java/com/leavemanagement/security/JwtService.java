package com.leavemanagement.security;

import com.leavemanagement.entity.UserAccount;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/** Creates the signed login token (JWT). */
@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final long expiryMinutes;

    public JwtService(JwtEncoder jwtEncoder, @Value("${app.jwt.expiry-minutes:60}") long expiryMinutes) {
        this.jwtEncoder = jwtEncoder;
        this.expiryMinutes = expiryMinutes;
    }

    public long getExpirySeconds() {
        return expiryMinutes * 60;
    }

    public String createToken(UserAccount account) {
        Instant now = Instant.now();

        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer("leave-management")
                .issuedAt(now)
                .expiresAt(now.plus(expiryMinutes, ChronoUnit.MINUTES))
                .subject(account.getUsername())
                .claim("accountId", account.getAccountId())
                .claim("role", account.getRole().name());

        if (account.getEmployee() != null) {
            claims.claim("empId", account.getEmployee().getEmpId());
        }

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }
}
