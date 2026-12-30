package com.stayease.authservice.service;

import com.stayease.authservice.dto.CreateStaffRequest;
import com.stayease.authservice.dto.StaffResponse;
import com.stayease.authservice.dto.UpdateStaffRequest;
import com.stayease.authservice.entity.User;
import com.stayease.authservice.entity.UserRole;
import com.stayease.authservice.exception.DuplicateResourceException;
import com.stayease.authservice.exception.ResourceNotFoundException;
import com.stayease.authservice.repository.UserRepository;
import com.stayease.authservice.util.PhoneNumberUtils;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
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
                (search == null || search.isBlank()) ? null : search.trim().toLowerCase(Locale.ROOT);

        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(root.get("role").in(STAFF_ROLES));

            if (role != null) {
                predicates.add(cb.equal(root.get("role"), role));
            }
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            if (normalizedSearch != null) {
                String pattern = "%" + normalizedSearch + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("fullName")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("department"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("jobTitle"), "")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return userRepository
                .findAll(spec, pageable)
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
        user.setPhone(PhoneNumberUtils.normalizeOptional(request.phone()));
        user.setRole(request.role());
        user.setDepartment(blankToNull(request.department()));
        user.setJobTitle(blankToNull(request.jobTitle()));
        user.setPassword(passwordEncoder.encode(request.temporaryPassword()));
        user.setActive(true);

        return toResponse(userRepository.save(user));
    }

    public StaffResponse updateStaff(UUID id, UpdateStaffRequest request) {
        return updateStaff(id, request, null);
    }

    public StaffResponse updateStaff(UUID id, UpdateStaffRequest request, String actorEmail) {
        User user = findStaffOrThrow(id);
        boolean isSelf = actorEmail != null
                && user.getEmail().equalsIgnoreCase(actorEmail.trim());

        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.phone() != null) {
            user.setPhone(PhoneNumberUtils.normalizeOptional(request.phone()));
        }
        if (request.role() != null) {
            if (request.role() == UserRole.CUSTOMER) {
                throw new IllegalArgumentException("Staff role must be ADMIN or RECEPTIONIST.");
            }
            if (isSelf && user.getRole() == UserRole.ADMIN && request.role() != UserRole.ADMIN) {
                throw new IllegalStateException("You cannot remove your own Administrator role.");
            }
            if (user.getRole() == UserRole.ADMIN
                    && request.role() != UserRole.ADMIN
                    && user.isActive()
                    && userRepository.countByRoleAndActiveTrue(UserRole.ADMIN) <= 1) {
                throw new IllegalStateException("At least one active Administrator account is required.");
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
            if (!request.active()) {
                assertCanDeactivate(user, actorEmail);
            }
            user.setActive(request.active());
        }

        return toResponse(userRepository.save(user));
    }

    public StaffResponse setActive(UUID id, boolean active) {
        return setActive(id, active, null);
    }

    public StaffResponse setActive(UUID id, boolean active, String actorEmail) {
        User user = findStaffOrThrow(id);
        if (!active) {
            assertCanDeactivate(user, actorEmail);
        }
        user.setActive(active);
        return toResponse(userRepository.save(user));
    }

    private void assertCanDeactivate(User target, String actorEmail) {
        if (actorEmail != null && target.getEmail().equalsIgnoreCase(actorEmail.trim())) {
            throw new IllegalStateException("You cannot deactivate your own account.");
        }
        if (target.getRole() == UserRole.ADMIN
                && target.isActive()
                && userRepository.countByRoleAndActiveTrue(UserRole.ADMIN) <= 1) {
            throw new IllegalStateException("At least one active Administrator account is required.");
        }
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
