package com.stayease.authservice.service;

import com.stayease.authservice.dto.CreateStaffRequest;
import com.stayease.authservice.dto.StaffResponse;
import com.stayease.authservice.dto.UpdateStaffRequest;
import com.stayease.authservice.entity.User;
import com.stayease.authservice.entity.UserRole;
import com.stayease.authservice.exception.DuplicateResourceException;
import com.stayease.authservice.exception.ResourceNotFoundException;
import com.stayease.authservice.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class StaffService {

    private static final List<UserRole> STAFF_ROLES =
            List.of(UserRole.ADMIN, UserRole.RECEPTIONIST);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public StaffService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public Page<StaffResponse> listStaff(
            String search,
            UserRole role,
            Boolean active,
            Pageable pageable
    ) {
        if (role == UserRole.CUSTOMER) {
            throw new IllegalArgumentException("Staff role must be ADMIN or RECEPTIONIST.");
        }
        String normalizedSearch =
                (search == null || search.isBlank()) ? null : search.trim();

        return userRepository
                .findStaff(STAFF_ROLES, role, active, normalizedSearch, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public StaffResponse getStaffById(UUID id) {
        User user = findStaffOrThrow(id);
        return toResponse(user);
    }

    public StaffResponse createStaff(CreateStaffRequest request) {
        if (request.role() == UserRole.CUSTOMER) {
            throw new IllegalArgumentException("Staff role must be ADMIN or RECEPTIONIST.");
        }

        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(blankToNull(request.phone()));
        user.setRole(request.role());
        user.setDepartment(blankToNull(request.department()));
        user.setJobTitle(blankToNull(request.jobTitle()));
        user.setPassword(passwordEncoder.encode(request.temporaryPassword()));
        user.setActive(true);

        return toResponse(userRepository.save(user));
    }

    public StaffResponse updateStaff(UUID id, UpdateStaffRequest request) {
        User user = findStaffOrThrow(id);

        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.phone() != null) {
            user.setPhone(blankToNull(request.phone()));
        }
        if (request.role() != null) {
            if (request.role() == UserRole.CUSTOMER) {
                throw new IllegalArgumentException("Staff role must be ADMIN or RECEPTIONIST.");
            }
            user.setRole(request.role());
        }
        if (request.department() != null) {
            user.setDepartment(blankToNull(request.department()));
        }
        if (request.jobTitle() != null) {
            user.setJobTitle(blankToNull(request.jobTitle()));
        }
        if (request.active() != null) {
            user.setActive(request.active());
        }

        return toResponse(userRepository.save(user));
    }

    public StaffResponse setActive(UUID id, boolean active) {
        User user = findStaffOrThrow(id);
        user.setActive(active);
        return toResponse(userRepository.save(user));
    }

    private User findStaffOrThrow(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found."));
        if (!STAFF_ROLES.contains(user.getRole())) {
            throw new ResourceNotFoundException("Staff member not found.");
        }
        return user;
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    private StaffResponse toResponse(User user) {
        return new StaffResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.isActive(),
                user.getDepartment(),
                user.getJobTitle(),
                user.getLastLoginAt(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
