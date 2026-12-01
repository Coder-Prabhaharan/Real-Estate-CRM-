package com.estatehub.crm.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ReportDtos {

    private ReportDtos() {
    }

    public record Response(
            String report,
            String title,
            LocalDate from,
            LocalDate to,
            Map<String, Object> summary,
            List<Map<String, Object>> rows,
            List<Map<String, Object>> series,
            Map<String, Object> breakdown
    ) {
    }

    public record AgentPerformance(
            Long employeeId,
            String employeeCode,
            String employeeName,
            String designation,
            String department,
            long totalLeads,
            long convertedLeads,
            long siteVisits,
            long dealsWon,
            BigDecimal revenue,
            double conversionRate
    ) {
    }
}
