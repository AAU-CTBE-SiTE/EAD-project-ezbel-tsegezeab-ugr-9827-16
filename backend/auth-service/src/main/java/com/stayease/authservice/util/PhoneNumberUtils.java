package com.stayease.authservice.util;

import java.util.regex.Pattern;

/**
 * Validates and normalizes Ethiopian and international phone numbers to E.164 format.
 */
public final class PhoneNumberUtils {

    private static final Pattern ALLOWED_RAW_CHARS = Pattern.compile("^[\\d+\\s()\\-.]+$");
    private static final Pattern ETH_INTERNATIONAL = Pattern.compile("^\\+251[1-9]\\d{8}$");
    private static final Pattern ETH_LOCAL_MOBILE = Pattern.compile("^0[79]\\d{8}$");
    private static final Pattern ETH_LOCAL_LANDLINE = Pattern.compile("^0(?:11|22|25|33|46|47|57|58)\\d{7}$");
    private static final Pattern E164_GENERAL = Pattern.compile("^\\+[1-9]\\d{6,14}$");

    private PhoneNumberUtils() {
    }

    /**
     * Validates and normalizes a phone number.
     * Returns null when input is null or blank (use Bean Validation @NotBlank when required).
     */
    public static String normalizeOptional(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            return null;
        }
        return normalizeRequired(rawPhone);
    }

    /**
     * Validates and normalizes a required phone number to canonical E.164 format.
     * Supports Ethiopian mobile/landline (09..., 07..., 011..., +251..., 251..., 00251...)
     * and standard international E.164 numbers (+countryCode followed by digits, 7-15 digits).
     */
    public static String normalizeRequired(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            throw new IllegalArgumentException("Phone number is required.");
        }

        String trimmed = rawPhone.trim();
        if (!ALLOWED_RAW_CHARS.matcher(trimmed).matches()) {
            throw new IllegalArgumentException(
                    "Phone number contains invalid characters. Use digits, spaces, hyphens, parentheses, or a leading +."
            );
        }

        String compact = trimmed.replaceAll("[\\s()\\-.]", "");

        // Only a single leading '+' is allowed
        if (compact.indexOf('+', 1) >= 0) {
            throw new IllegalArgumentException("Phone number may only contain a single leading '+'.");
        }

        // Convert international 00 prefix to +
        if (compact.startsWith("00")) {
            compact = "+" + compact.substring(2);
        }

        // Ethiopian local mobile (09XXXXXXXX, 07XXXXXXXX) or landline (011XXXXXXX, etc.)
        if (ETH_LOCAL_MOBILE.matcher(compact).matches() || ETH_LOCAL_LANDLINE.matcher(compact).matches()) {
            return "+251" + compact.substring(1);
        }

        // Ethiopian number without '+' (2519XXXXXXXX, 2517XXXXXXXX, 25111XXXXXXX)
        if (compact.startsWith("251") && compact.length() == 12) {
            compact = "+" + compact;
        }

        // Validate Ethiopian international length strictly (must be exactly +251 + 9 digits)
        if (compact.startsWith("+251")) {
            if (!ETH_INTERNATIONAL.matcher(compact).matches()) {
                throw new IllegalArgumentException(
                        "Invalid Ethiopian phone number. Use format +2519XXXXXXXX, +2517XXXXXXXX, 09XXXXXXXX, 07XXXXXXXX, or 011XXXXXXX."
                );
            }
            return compact;
        }

        // Other international numbers must be valid E.164 (+ followed by 7-15 digits, country code 1-9)
        if (E164_GENERAL.matcher(compact).matches()) {
            return compact;
        }

        throw new IllegalArgumentException(
                "Please enter a valid Ethiopian phone number (e.g. +251911223344 or 0911223344) or international E.164 number (e.g. +14155550100)."
        );
    }
}
