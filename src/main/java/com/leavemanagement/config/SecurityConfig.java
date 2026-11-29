package com.leavemanagement.config;

import com.leavemanagement.security.AccountJwtConverter;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

/**
 * Step 10 - the single place that decides WHO may call WHICH endpoint.
 *
 * Roles:  ADMIN   = manages everything
 *         MANAGER = decides leave of the people who report to them
 *         EMPLOYEE= own leave only
 * "Own data only" rules (e.g. you can only apply for yourself) are checked inside the services.
 */
@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // ---------- JWT signing / verifying (HS256 with a shared secret) ----------

    private SecretKey secretKey(String secret) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("app.jwt.secret must be at least 32 characters long");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    public JwtEncoder jwtEncoder(@Value("${app.jwt.secret}") String secret) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(secretKey(secret)));
    }

    @Bean
    public JwtDecoder jwtDecoder(@Value("${app.jwt.secret}") String secret) {
        return NimbusJwtDecoder.withSecretKey(secretKey(secret)).macAlgorithm(MacAlgorithm.HS256).build();
    }

    // ---------- access rules ----------

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, AccountJwtConverter accountJwtConverter) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)          // no cookies/sessions -> CSRF not needed
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // public: login + the test frontend files + error page
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers("/", "/index.html", "/style.css", "/app.js", "/favicon.ico", "/error").permitAll()

                        // accounts: admin only
                        .requestMatchers("/api/accounts/**").hasRole("ADMIN")

                        // departments & leave types: everyone logged in can read, only admin can change
                        .requestMatchers(HttpMethod.GET, "/api/departments/**", "/api/leave-types/**").authenticated()
                        .requestMatchers("/api/departments/**", "/api/leave-types/**").hasRole("ADMIN")

                        // employees
                        .requestMatchers(HttpMethod.GET, "/api/employees").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/employees/manager/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/employees/*").authenticated()
                        .requestMatchers("/api/employees/**").hasRole("ADMIN")

                        // leave policy / balance: admin changes; reading is checked per employee in the service
                        .requestMatchers(HttpMethod.GET, "/api/employee-leaves").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/employee-leaves/**").authenticated()
                        .requestMatchers("/api/employee-leaves/**").hasRole("ADMIN")

                        // leave requests
                        .requestMatchers(HttpMethod.GET, "/api/leave-requests").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT,
                                "/api/leave-requests/*/approve",
                                "/api/leave-requests/*/reject",
                                "/api/leave-requests/*/approve-cancellation",
                                "/api/leave-requests/*/reject-cancellation").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/leave-requests/**").authenticated()

                        // everything else (including /api/auth/me) needs a valid token
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth -> oauth
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(accountJwtConverter))
                        .authenticationEntryPoint((request, response, ex) -> {
                            String message = ex instanceof BadCredentialsException
                                    ? "Your account is inactive or no longer exists"
                                    : "Missing, invalid or expired token. Log in with POST /api/auth/login";
                            writeError(response, HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized", message);
                        })
                        .accessDeniedHandler((request, response, ex) ->
                                writeError(response, HttpServletResponse.SC_FORBIDDEN, "Forbidden",
                                        "Your role is not allowed to perform this action")));
        return http.build();
    }

    // Same JSON shape as ErrorResponse (all texts are fixed strings, so no escaping is needed)
    private void writeError(HttpServletResponse response, int status, String error, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.getWriter().write("{\"timestamp\":\"" + LocalDateTime.now() + "\",\"status\":" + status
                + ",\"error\":\"" + error + "\",\"message\":\"" + message + "\",\"fieldErrors\":{}}");
    }
}
