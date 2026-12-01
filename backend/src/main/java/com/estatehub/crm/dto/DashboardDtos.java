package com.estatehub.crm.dto;

import java.math.BigDecimal;
import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record ChartPoint(String label, double value) {
    }

    public record LabelValue(String label, long value) {
    }

    public record Summary(
            long totalProperties,
            long availableProperties,
            long soldProperties,
            long rentedProperties,
            long reservedProperties,
            long totalLeads,
            long newLeads,
            long convertedLeads,
            long lostLeads,
            long openLeads,
            long totalCustomers,
            long totalEmployees,
            long upcomingFollowUps,
            long overdueFollowUps,
            long scheduledSiteVisits,
            long totalDeals,
            long activeDeals,
            long closedWonDeals,
            BigDecimal totalSales,
            BigDecimal monthlyRevenue,
            BigDecimal pipelineValue,
            double leadConversionRate
    ) {
    }

    public record Response(
            Summary summary,
            List<ChartPoint> monthlyLeads,
            List<ChartPoint> monthlyRevenue,
            List<LabelValue> propertyStatus,
            List<LabelValue> leadSources,
            List<LabelValue> leadStatuses,
            List<LeadDtos.Response> recentLeads,
            List<FollowUpDtos.Response> upcomingMeetings,
            List<SiteVisitDtos.Response> upcomingVisits,
            List<ActivityDtos.Response> recentActivities,
            List<ReportDtos.AgentPerformance> topAgents
    ) {
    }
}
