package com.stayease.authservice;

import com.stayease.authservice.dto.CreateStaffRequest;
import com.stayease.authservice.dto.LoginRequest;
import com.stayease.authservice.dto.RegisterRequest;
import com.stayease.authservice.entity.User;
import com.stayease.authservice.entity.UserRole;
import com.stayease.authservice.exception.DuplicateResourceException;
import com.stayease.authservice.repository.UserRepository;
import com.stayease.authservice.service.AuthService;
import com.stayease.authservice.service.JwtService;
import com.stayease.authservice.service.StaffService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.lang.reflect.Field;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceUnitTests {

    private UserRepository userRepository;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;
    private StaffService staffService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService("stayease-unit-test-secret-key-at-least-32-bytes", 3600000L);
        authService = new AuthService(userRepository, passwordEncoder, jwtService);
        staffService = new StaffService(userRepository, passwordEncoder);
    }

    @Test
    void registerAssignsCustomerRoleHashesPasswordAndIssuesJwt() {
        when(userRepository.existsByEmail("guest@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            setField(u, "id", UUID.randomUUID());
            return u;
        });

        AuthService.LoginResult result = authService.register(
                new RegisterRequest("Ada Lovelace", "GUEST@Example.com", "+251911000000", "StrongPass1")
        );

        assertEquals(UserRole.CUSTOMER, result.user().role());
        assertEquals("guest@example.com", result.user().email());
        assertTrue(result.user().active());
        assertNotNull(result.token());
        assertEquals(result.user().id(), jwtService.extractUserId(result.token()));
        assertEquals("guest@example.com", jwtService.extractEmail(result.token()));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmail("dup@example.com")).thenReturn(true);

        assertThrows(
                DuplicateResourceException.class,
                () -> authService.register(new RegisterRequest("Test", "dup@example.com", "1234567", "StrongPass1"))
        );
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginRejectsInactiveAccount() {
        User user = new User();
        setField(user, "id", UUID.randomUUID());
        user.setEmail("inactive@example.com");
        user.setPassword(passwordEncoder.encode("StrongPass1"));
        user.setRole(UserRole.RECEPTIONIST);
        user.setActive(false);

        when(userRepository.findByEmail("inactive@example.com")).thenReturn(Optional.of(user));

        assertThrows(
                BadCredentialsException.class,
                () -> authService.login(new LoginRequest("inactive@example.com", "StrongPass1"))
        );
    }

    @Test
    void createStaffRejectsCustomerRole() {
        assertThrows(
                IllegalArgumentException.class,
                () -> staffService.createStaff(new CreateStaffRequest(
                        "Staff One",
                        "staff@example.com",
                        "+251911000001",
                        UserRole.CUSTOMER,
                        "Front Desk",
                        "Agent",
                        "TempPass123"
                ))
        );
    }

    private static void setField(Object target, String fieldName, Object value) {
        try {
            Field f = target.getClass().getDeclaredField(fieldName);
            f.setAccessible(true);
            f.set(target, value);
        } catch (ReflectiveOperationException e) {
            throw new RuntimeException(e);
        }
    }
}
