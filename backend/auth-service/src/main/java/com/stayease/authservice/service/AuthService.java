package com.stayease.authservice.service;

import com.stayease.authservice.dto.*;
import com.stayease.authservice.entity.User;
import com.stayease.authservice.entity.UserRole;
import com.stayease.authservice.exception.DuplicateResourceException;
import com.stayease.authservice.repository.UserRepository;
import com.stayease.authservice.util.PhoneNumberUtils;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public LoginResult register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(PhoneNumberUtils.normalizeOptional(request.phone()));
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(UserRole.CUSTOMER);
        user.setActive(true);

        User savedUser = userRepository.save(user);

        return new LoginResult(
                toUserResponse(savedUser),
                jwtService.generateToken(savedUser)
        );
    }

    @Transactional
    public LoginResult login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new BadCredentialsException("Invalid email or password.")
                );

        if (!user.isActive()
                || !passwordEncoder.matches(
                request.password(),
                user.getPassword()
        )) {
            throw new BadCredentialsException("Invalid email or password.");
        }

        user.setLastLoginAt(LocalDateTime.now());
        User updated = userRepository.save(user);

        return new LoginResult(
                toUserResponse(updated),
                jwtService.generateToken(updated)
        );
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(UserDetails userDetails) {
        User user = findUserByEmail(userDetails.getUsername());
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(
            UserDetails userDetails,
            UpdateProfileRequest request
    ) {
        User user = findUserByEmail(userDetails.getUsername());
        user.setFullName(request.fullName().trim());
        user.setPhone(PhoneNumberUtils.normalizeOptional(request.phone()));
        return toUserResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(
            UserDetails userDetails,
            ChangePasswordRequest request
    ) {
        User user = findUserByEmail(userDetails.getUsername());

        if (!passwordEncoder.matches(
                request.currentPassword(),
                user.getPassword()
        )) {
            throw new BadCredentialsException("Current password is incorrect.");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new BadCredentialsException("User account not found.")
                );
    }

    private UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    public record LoginResult(UserResponse user, String token) {
    }
}
