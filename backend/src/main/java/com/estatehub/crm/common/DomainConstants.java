package com.estatehub.crm.common;

import java.util.List;

/**
 * Central place for the business vocabulary used across the API.
 * Keeping the allowed values here prevents enum drift between modules.
 */
public final class DomainConstants {

    private DomainConstants() {
    }

    public static final List<String> ROLES = List.of("SUPER_ADMIN", "ADMIN", "SALES_AGENT");

    public static final List<String> PROPERTY_TYPES = List.of(
            "APARTMENT", "INDEPENDENT_HOUSE", "VILLA", "RESIDENTIAL_LAND",
            "COMMERCIAL", "OFFICE_SPACE", "SHOP", "AGRICULTURAL_LAND");

    public static final List<String> LISTING_TYPES = List.of("SALE", "RENT");

    public static final List<String> PROPERTY_STATUSES = List.of(
            "AVAILABLE", "RESERVED", "SOLD", "RENTED", "INACTIVE");

    public static final List<String> FURNISHING_STATUSES = List.of(
            "UNFURNISHED", "SEMI_FURNISHED", "FURNISHED");

    public static final List<String> LEAD_SOURCES = List.of(
            "WEBSITE", "FACEBOOK", "INSTAGRAM", "GOOGLE_ADS", "REFERRAL",
            "WALK_IN", "PHONE_CALL", "OTHER");

    public static final List<String> LEAD_STATUSES = List.of(
            "NEW", "CONTACTED", "INTERESTED", "SITE_VISIT_SCHEDULED",
            "NEGOTIATION", "CONVERTED", "LOST");

    public static final List<String> PRIORITIES = List.of("HIGH", "MEDIUM", "LOW");

    public static final List<String> CUSTOMER_TYPES = List.of("BUYER", "SELLER", "TENANT", "LANDLORD");

    public static final List<String> CUSTOMER_STATUSES = List.of("ACTIVE", "INACTIVE", "CONVERTED");

    public static final List<String> EMPLOYEE_STATUSES = List.of("ACTIVE", "INACTIVE");

    public static final List<String> FOLLOW_UP_TYPES = List.of(
            "CALL", "MEETING", "SITE_VISIT", "EMAIL", "WHATSAPP");

    public static final List<String> TASK_STATUSES = List.of(
            "PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED");

    public static final List<String> SITE_VISIT_STATUSES = List.of(
            "SCHEDULED", "COMPLETED", "CANCELLED", "RESCHEDULED");

    public static final List<String> DEAL_STATUSES = List.of(
            "NEW", "NEGOTIATION", "AGREEMENT", "CLOSED_WON", "CLOSED_LOST");

    public static final List<String> TRANSACTION_TYPES = List.of(
            "ADVANCE", "INSTALLMENT", "FINAL", "REFUND");

    public static final List<String> PAYMENT_MODES = List.of(
            "CASH", "CHEQUE", "BANK_TRANSFER", "UPI", "CARD", "OTHER");

    public static final List<String> NOTIFICATION_TYPES = List.of(
            "LEAD", "FOLLOW_UP", "SITE_VISIT", "TASK", "DEAL", "INFO");

    public static String pattern(List<String> values) {
        return "^(?:" + String.join("|", values) + ")$";
    }

    public static String label(String value) {
        if (value == null) return "";
        String cleaned = value.replace('_', ' ').toLowerCase();
        StringBuilder sb = new StringBuilder();
        for (String word : cleaned.split(" ")) {
            if (word.isEmpty()) continue;
            if (sb.length() > 0) sb.append(' ');
            sb.append(Character.toUpperCase(word.charAt(0))).append(word.substring(1));
        }
        return sb.toString();
    }
}
