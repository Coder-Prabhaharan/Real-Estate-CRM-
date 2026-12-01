package com.estatehub.crm.service;

import com.estatehub.crm.dto.ActivityDtos;
import com.estatehub.crm.dto.DashboardDtos;
import com.estatehub.crm.dto.FollowUpDtos;
import com.estatehub.crm.dto.LeadDtos;
import com.estatehub.crm.dto.ReportDtos;
import com.estatehub.crm.dto.SiteVisitDtos;
import com.estatehub.crm.entity.Lead;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.DealRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.FollowUpRepository;
import com.estatehub.crm.repository.LeadRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.repository.SiteVisitRepository;
import com.estatehub.crm.repository.TaskRepository;
import com.estatehub.crm.repository.UserRepository;
import com.estatehub.crm.security.CurrentUserService;
import com.estatehub.crm.util.TimeUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("MMM yyyy");
    private static final List<String> OPEN_FOLLOW_UP_STATUSES = List.of("PENDING", "IN_PROGRESS");
    private static final List<String> OPEN_LEAD_STATUSES =
            List.of("NEW", "CONTACTED", "INTERESTED", "SITE_VISIT_SCHEDULED", "NEGOTIATION");

    private final PropertyRepository propertyRepository;
    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;
    private final DealRepository dealRepository;
    private final FollowUpRepository followUpRepository;
    private final TaskRepository taskRepository;
    private final SiteVisitRepository siteVisitRepository;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;
    private final EmployeeService employeeService;
    private final CurrentUserService currentUserService;

    public DashboardService(PropertyRepository propertyRepository, LeadRepository leadRepository,
                            CustomerRepository customerRepository, EmployeeRepository employeeRepository,
                            DealRepository dealRepository, FollowUpRepository followUpRepository,
                            TaskRepository taskRepository, SiteVisitRepository siteVisitRepository,
                            UserRepository userRepository, ActivityLogService activityLogService,
                            EmployeeService employeeService, CurrentUserService currentUserService) {
        this.propertyRepository = propertyRepository;
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.employeeRepository = employeeRepository;
        this.dealRepository = dealRepository;
        this.followUpRepository = followUpRepository;
        this.taskRepository = taskRepository;
        this.siteVisitRepository = siteVisitRepository;
        this.userRepository = userRepository;
        this.activityLogService = activityLogService;
        this.employeeService = employeeService;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public DashboardDtos.Response summary() {
        boolean agent = currentUserService.hasRole("SALES_AGENT");
        Long agentId = agent ? currentUserService.getCurrentEmployeeId() : null;

        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate leadStart = today.minusMonths(11).withDayOfMonth(1);
        LocalDate revenueStart = today.minusMonths(5).withDayOfMonth(1);

        Map<String, Long> propertyStatuses = toCountMap(propertyRepository.countGroupedByStatus());
        long totalProperties = propertyRepository.count();

        long totalLeads = agent ? leadRepository.countByAssignedAgentId(agentId) : leadRepository.count();
        long newLeads = countLeads("NEW", agent, agentId);
        long convertedLeads = countLeads("CONVERTED", agent, agentId);
        long lostLeads = countLeads("LOST", agent, agentId);
        long openLeads = agent ? leadRepository.countOpenLeadsForAgent(agentId) : leadRepository.countOpenLeads();

        long totalCustomers = agent ? customerRepository.countByAssignedAgentId(agentId) : customerRepository.count();

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime sevenDays = now.plusDays(7);
        long upcomingFollowUps = agent
                ? followUpRepository.countByAssignedToIdAndFollowUpDateBetweenAndStatusIn(agentId, now, sevenDays, OPEN_FOLLOW_UP_STATUSES)
                : followUpRepository.countByFollowUpDateBetweenAndStatusIn(now, sevenDays, OPEN_FOLLOW_UP_STATUSES);
        long overdueFollowUps = agent
                ? followUpRepository.countByAssignedToIdAndFollowUpDateBeforeAndStatusIn(agentId, now, OPEN_FOLLOW_UP_STATUSES)
                : followUpRepository.countByFollowUpDateBeforeAndStatusIn(now, OPEN_FOLLOW_UP_STATUSES);
        long scheduledVisits = agent
                ? siteVisitRepository.countByAgentIdAndStatus(agentId, "SCHEDULED")
                : siteVisitRepository.countByStatus("SCHEDULED");

        long totalDeals = agent ? dealRepository.countByAgentId(agentId) : dealRepository.count();
        long activeDeals = agent
                ? dealRepository.countByAgentIdAndStatus(agentId, "NEW")
                    + dealRepository.countByAgentIdAndStatus(agentId, "NEGOTIATION")
                    + dealRepository.countByAgentIdAndStatus(agentId, "AGREEMENT")
                : dealRepository.countByStatus("NEW") + dealRepository.countByStatus("NEGOTIATION")
                    + dealRepository.countByStatus("AGREEMENT");
        long closedWonDeals = agent
                ? dealRepository.countByAgentIdAndStatus(agentId, "CLOSED_WON")
                : dealRepository.countByStatus("CLOSED_WON");

        BigDecimal totalSales = agent ? dealRepository.sumClosedWonValueForAgent(agentId)
                : dealRepository.sumClosedWonValue();
        BigDecimal pipelineValue = agent ? dealRepository.sumOpenPipelineValueForAgent(agentId)
                : dealRepository.sumOpenPipelineValue();
        if (totalSales == null) totalSales = BigDecimal.ZERO;
        if (pipelineValue == null) pipelineValue = BigDecimal.ZERO;

        List<DashboardDtos.ChartPoint> monthlyLeads = monthlyLeads(agent, agentId, leadStart);
        List<DashboardDtos.ChartPoint> monthlyRevenue = monthlyRevenue(agent, agentId, revenueStart);
        BigDecimal monthlyRevenueValue = monthlyRevenue.stream()
                .filter(point -> point.label().equals(today.format(MONTH_FORMAT)))
                .map(point -> BigDecimal.valueOf(point.value()))
                .findFirst()
                .orElse(BigDecimal.ZERO);

        double conversionRate = totalLeads == 0 ? 0
                : BigDecimal.valueOf(convertedLeads * 100.0 / totalLeads)
                    .setScale(1, RoundingMode.HALF_UP).doubleValue();

        DashboardDtos.Summary summary = new DashboardDtos.Summary(
                totalProperties,
                propertyStatuses.getOrDefault("AVAILABLE", 0L),
                propertyStatuses.getOrDefault("SOLD", 0L),
                propertyStatuses.getOrDefault("RENTED", 0L),
                propertyStatuses.getOrDefault("RESERVED", 0L),
                totalLeads,
                newLeads,
                convertedLeads,
                lostLeads,
                openLeads,
                totalCustomers,
                employeeRepository.countByStatus("ACTIVE"),
                upcomingFollowUps,
                overdueFollowUps,
                scheduledVisits,
                totalDeals,
                activeDeals,
                closedWonDeals,
                totalSales,
                monthlyRevenueValue,
                pipelineValue,
                conversionRate
        );

        List<FollowUpDtos.Response> upcomingFollowUpsList = (agent
                ? followUpRepository.findTop6ByAssignedToIdAndFollowUpDateAfterAndStatusInOrderByFollowUpDateAsc(
                    agentId, now, OPEN_FOLLOW_UP_STATUSES)
                : followUpRepository.findTop6ByFollowUpDateAfterAndStatusInOrderByFollowUpDateAsc(
                    now, OPEN_FOLLOW_UP_STATUSES))
                .stream().map(ApiMappers::toFollowUp).toList();

        List<SiteVisitDtos.Response> upcomingVisits = (agent
                ? siteVisitRepository.findTop5ByAgentIdAndVisitDateAfterAndStatusInOrderByVisitDateAsc(
                    agentId, now, List.of("SCHEDULED", "RESCHEDULED"))
                : siteVisitRepository.findTop5ByVisitDateAfterAndStatusInOrderByVisitDateAsc(
                    now, List.of("SCHEDULED", "RESCHEDULED")))
                .stream().map(ApiMappers::toSiteVisit).toList();

        List<Lead> recentLeadEntities = agent
                ? leadRepository.findTop6ByAssignedAgentIdOrderByCreatedAtDesc(agentId)
                : leadRepository.findTop6ByOrderByCreatedAtDesc();
        List<LeadDtos.Response> recentLeads = recentLeadEntities.stream()
                .map(lead -> ApiMappers.toLead(lead,
                        customerRepository.existsByLeadId(lead.getId()),
                        lead.getCreatedBy() == null ? null
                                : userRepository.findById(lead.getCreatedBy()).map(u -> u.getFullName()).orElse(null)))
                .toList();

        List<ActivityDtos.Response> activities = activityLogService.recentForCurrentUser();

        List<ReportDtos.AgentPerformance> topAgents = new ArrayList<>();
        if (!agent) {
            topAgents.addAll(employeeService.performance().stream().limit(4).toList());
        }

        return new DashboardDtos.Response(
                summary,
                monthlyLeads,
                monthlyRevenue,
                toLabelValues(propertyStatuses),
                toLabelValues(toCountMap(leadRepository.countGroupedBySource())),
                toLabelValues(toCountMap(leadRepository.countGroupedByStatus())),
                recentLeads,
                upcomingFollowUpsList,
                upcomingVisits,
                activities,
                topAgents
        );
    }

    @Transactional(readOnly = true)
    public List<FollowUpDtos.Response> upcomingFollowUpsForCurrentUser(int limit) {
        LocalDateTime now = LocalDateTime.now();
        List<com.estatehub.crm.entity.FollowUp> items = currentUserService.hasRole("SALES_AGENT")
                ? followUpRepository.findTop6ByAssignedToIdAndFollowUpDateAfterAndStatusInOrderByFollowUpDateAsc(
                    currentUserService.getCurrentEmployeeId(), now, OPEN_FOLLOW_UP_STATUSES)
                : followUpRepository.findTop6ByFollowUpDateAfterAndStatusInOrderByFollowUpDateAsc(
                    now, OPEN_FOLLOW_UP_STATUSES);
        return items.stream().limit(limit).map(ApiMappers::toFollowUp).toList();
    }

    public List<String> openLeadStatuses() {
        return OPEN_LEAD_STATUSES;
    }

    private long countLeads(String status, boolean agent, Long agentId) {
        return agent ? leadRepository.countByStatusAndAssignedAgentId(status, agentId)
                : leadRepository.countByStatus(status);
    }

    private List<DashboardDtos.ChartPoint> monthlyLeads(boolean agent, Long agentId, LocalDate start) {
        List<Object[]> rows = agent
                ? leadRepository.countMonthlyForAgentSince(start.atStartOfDay(), agentId)
                : leadRepository.countMonthlySince(start.atStartOfDay());
        Map<String, Long> counts = new HashMap<>();
        for (Object[] row : rows) {
            counts.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
        }
        List<DashboardDtos.ChartPoint> points = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            LocalDate month = start.plusMonths(i);
            points.add(new DashboardDtos.ChartPoint(month.format(MONTH_FORMAT),
                    counts.getOrDefault(month.format(DateTimeFormatter.ofPattern("yyyy-MM")), 0L).doubleValue()));
        }
        return points;
    }

    private List<DashboardDtos.ChartPoint> monthlyRevenue(boolean agent, Long agentId, LocalDate start) {
        List<Object[]> rows = agent
                ? dealRepository.monthlyRevenueForAgentSince(start, agentId)
                : dealRepository.monthlyRevenueSince(start);
        Map<String, BigDecimal> revenue = new HashMap<>();
        for (Object[] row : rows) {
            revenue.put(String.valueOf(row[0]), new BigDecimal(row[1].toString()));
        }
        List<DashboardDtos.ChartPoint> points = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (int i = 0; i < 6; i++) {
            LocalDate month = start.plusMonths(i);
            if (month.isAfter(today)) break;
            BigDecimal value = revenue.getOrDefault(month.format(DateTimeFormatter.ofPattern("yyyy-MM")), BigDecimal.ZERO);
            points.add(new DashboardDtos.ChartPoint(month.format(MONTH_FORMAT), value.doubleValue()));
        }
        return points;
    }

    private Map<String, Long> toCountMap(List<Object[]> rows) {
        Map<String, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            map.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
        }
        return map;
    }

    private List<DashboardDtos.LabelValue> toLabelValues(Map<String, Long> map) {
        return map.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(entry -> new DashboardDtos.LabelValue(
                        com.estatehub.crm.common.DomainConstants.label(entry.getKey()), entry.getValue()))
                .toList();
    }
}
