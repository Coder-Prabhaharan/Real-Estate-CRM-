package com.estatehub.crm.dto;

import java.util.List;

public final class MetaDtos {

    private MetaDtos() {
    }

    public record OptionsResponse(
            List<String> roles,
            List<String> propertyTypes,
            List<String> listingTypes,
            List<String> propertyStatuses,
            List<String> furnishingStatuses,
            List<String> leadSources,
            List<String> leadStatuses,
            List<String> priorities,
            List<String> customerTypes,
            List<String> customerStatuses,
            List<String> employeeStatuses,
            List<String> followUpTypes,
            List<String> taskStatuses,
            List<String> siteVisitStatuses,
            List<String> dealStatuses,
            List<String> transactionTypes,
            List<String> paymentModes,
            List<String> cities,
            List<String> departments
    ) {
    }
}
