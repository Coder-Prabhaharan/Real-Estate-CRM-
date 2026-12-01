package com.estatehub.crm.service;

import com.estatehub.crm.common.DomainConstants;
import com.estatehub.crm.dto.ReportDtos;
import com.estatehub.crm.entity.Customer;
import com.estatehub.crm.entity.Deal;
import com.estatehub.crm.entity.DealTransaction;
import com.estatehub.crm.entity.FollowUp;
import com.estatehub.crm.entity.Lead;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.entity.SiteVisit;
import com.estatehub.crm.entity.Task;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.DealRepository;
import com.estatehub.crm.repository.FollowUpRepository;
import com.estatehub.crm.repository.LeadRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.repository.SiteVisitRepository;
import com.estatehub.crm.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
public class ReportService {

    private static final DateTimeFormatter MONTH_KEY = DateTimeFormatter.ofPattern("yyyy-MM");
    private static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MMM yyyy");
    private static final DateTimeFormatter DATE_LABEL = DateTimeFormatter.ofPattern("dd MMM yyyy");
    private static final DateTimeFormatter DATE_TIME_LABEL = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    private final PropertyRepository propertyRepository;
    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final DealRepository dealRepository;
    private final SiteVisitRepository siteVisitRepository;
    private final FollowUpRepository followUpRepository;
    private final TaskRepository taskRepository;
    private final EmployeeService employeeService;

    public ReportService(PropertyRepository propertyRepository, LeadRepository leadRepository,
                         CustomerRepository customerRepository, DealRepository dealRepository,
                         SiteVisitRepository siteVisitRepository, FollowUpRepository followUpRepository,
                         TaskRepository taskRepository, EmployeeService employeeService) {
        this.propertyRepository = propertyRepository;
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.dealRepository = dealRepository;
        this.siteVisitRepository = siteVisitRepository;
        this.followUpRepository = followUpRepository;
        this.taskRepository = taskRepository;
        this.employeeService = employeeService;
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response properties(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<Property> properties = propertyRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(
                startOf(range[0]), endOf(range[1]));

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> statuses = new LinkedHashMap<>();
        Map<String, Long> types = new LinkedHashMap<>();
        Map<String, Long> listingTypes = new LinkedHashMap<>();
        Map<String, Long> cities = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();
        BigDecimal totalValue = BigDecimal.ZERO;
        BigDecimal totalPrice = BigDecimal.ZERO;
        int sold = 0, rented = 0, available = 0, reserved = 0, inactive = 0;

        for (Property property : properties) {
            rows.add(row(
                    "propertyCode", property.getPropertyCode(),
                    "title", property.getTitle(),
                    "type", DomainConstants.label(property.getPropertyType()),
                    "listingType", DomainConstants.label(property.getListingType()),
                    "city", property.getCity(),
                    "price", property.getPrice(),
                    "status", DomainConstants.label(property.getStatus()),
                    "createdAt", formatDate(property.getCreatedAt())
            ));
            increment(statuses, DomainConstants.label(property.getStatus()));
            increment(types, DomainConstants.label(property.getPropertyType()));
            increment(listingTypes, DomainConstants.label(property.getListingType()));
            increment(cities, property.getCity());
            if (property.getPrice() != null) {
                totalValue = totalValue.add(property.getPrice());
                totalPrice = totalPrice.add(property.getPrice());
            }
            if ("SOLD".equals(property.getStatus())) sold++;
            if ("RENTED".equals(property.getStatus())) rented++;
            if ("AVAILABLE".equals(property.getStatus())) available++;
            if ("RESERVED".equals(property.getStatus())) reserved++;
            if ("INACTIVE".equals(property.getStatus())) inactive++;
            addSeries(series, property.getCreatedAt(), property.getPrice() == null ? 0 : property.getPrice().doubleValue());
        }

        Map<String, Object> summary = row(
                "totalProperties", properties.size(),
                "available", available,
                "reserved", reserved,
                "sold", sold,
                "rented", rented,
                "inactive", inactive,
                "totalListedValue", totalValue,
                "averagePrice", properties.isEmpty() ? BigDecimal.ZERO
                        : totalPrice.divide(BigDecimal.valueOf(properties.size()), 2, RoundingMode.HALF_UP)
        );

        Map<String, Object> breakdown = row(
                "byStatus", toLabelValues(statuses),
                "byType", toLabelValues(types),
                "byListingType", toLabelValues(listingTypes),
                "byCity", toLabelValues(cities)
        );

        return new ReportDtos.Response("properties", "Property Inventory Report", range[0], range[1],
                summary, rows, series(series, "Property value"), breakdown);
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response leads(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<Lead> leads = leadRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(
                startOf(range[0]), endOf(range[1]));

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> statuses = new LinkedHashMap<>();
        Map<String, Long> sources = new LinkedHashMap<>();
        Map<String, Long> agents = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();
        BigDecimal totalBudget = BigDecimal.ZERO;
        int converted = 0, lost = 0, open = 0;

        for (Lead lead : leads) {
            rows.add(row(
                    "leadCode", lead.getLeadCode(),
                    "customerName", lead.getCustomerName(),
                    "phone", lead.getPhone(),
                    "source", DomainConstants.label(lead.getLeadSource()),
                    "status", DomainConstants.label(lead.getStatus()),
                    "priority", DomainConstants.label(lead.getPriority()),
                    "agent", lead.getAssignedAgent() == null ? "Unassigned" : lead.getAssignedAgent().getFullName(),
                    "budget", lead.getBudget(),
                    "createdAt", formatDate(lead.getCreatedAt())
            ));
            increment(statuses, DomainConstants.label(lead.getStatus()));
            increment(sources, DomainConstants.label(lead.getLeadSource()));
            increment(agents, lead.getAssignedAgent() == null ? "Unassigned" : lead.getAssignedAgent().getFullName());
            if (lead.getBudget() != null) totalBudget = totalBudget.add(lead.getBudget());
            if ("CONVERTED".equals(lead.getStatus())) converted++;
            else if ("LOST".equals(lead.getStatus())) lost++;
            else open++;
            addSeries(series, lead.getCreatedAt(), 1);
        }

        double conversionRate = leads.isEmpty() ? 0
                : BigDecimal.valueOf(converted * 100.0 / leads.size()).setScale(1, RoundingMode.HALF_UP).doubleValue();

        Map<String, Object> summary = row(
                "totalLeads", leads.size(),
                "converted", converted,
                "lost", lost,
                "open", open,
                "conversionRate", conversionRate,
                "totalBudget", totalBudget
        );

        Map<String, Object> breakdown = row(
                "byStatus", toLabelValues(statuses),
                "bySource", toLabelValues(sources),
                "byAgent", toLabelValues(agents)
        );

        return new ReportDtos.Response("leads", "Lead Conversion Report", range[0], range[1],
                summary, rows, series(series, "Leads created"), breakdown);
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response sales(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<Deal> created = dealRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(
                startOf(range[0]), endOf(range[1]));
        List<Deal> closed = dealRepository.findByClosedDateBetweenOrderByClosedDateDesc(range[0], range[1]);

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> statuses = new LinkedHashMap<>();
        Map<String, Long> agents = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();
        BigDecimal closedValue = BigDecimal.ZERO;
        BigDecimal collected = BigDecimal.ZERO;
        BigDecimal pipeline = BigDecimal.ZERO;
        int won = 0, lost = 0, open = 0;

        for (Deal deal : closed) {
            if (!"CLOSED_WON".equals(deal.getStatus())) continue;
            closedValue = closedValue.add(deal.getDealValue() == null ? BigDecimal.ZERO : deal.getDealValue());
            collected = collected.add(collectedFor(deal));
            addSeries(series, deal.getClosedDate() == null ? null : deal.getClosedDate().atStartOfDay(),
                    deal.getDealValue() == null ? 0 : deal.getDealValue().doubleValue());
        }

        for (Deal deal : created) {
            rows.add(row(
                    "dealCode", deal.getDealCode(),
                    "title", deal.getTitle(),
                    "customer", deal.getCustomer() == null ? "" : deal.getCustomer().getFullName(),
                    "property", deal.getProperty() == null ? "" : deal.getProperty().getTitle(),
                    "agent", deal.getAgent() == null ? "Unassigned" : deal.getAgent().getFullName(),
                    "dealValue", deal.getDealValue(),
                    "collected", collectedFor(deal),
                    "status", DomainConstants.label(deal.getStatus()),
                    "expectedCloseDate", formatDate(deal.getExpectedCloseDate()),
                    "closedDate", formatDate(deal.getClosedDate())
            ));
            increment(statuses, DomainConstants.label(deal.getStatus()));
            increment(agents, deal.getAgent() == null ? "Unassigned" : deal.getAgent().getFullName());
            if ("CLOSED_WON".equals(deal.getStatus())) won++;
            else if ("CLOSED_LOST".equals(deal.getStatus())) lost++;
            else {
                open++;
                pipeline = pipeline.add(deal.getDealValue() == null ? BigDecimal.ZERO : deal.getDealValue());
            }
        }

        Map<String, Object> summary = row(
                "totalDeals", created.size(),
                "won", won,
                "lost", lost,
                "open", open,
                "closedValue", closedValue,
                "collected", collected,
                "pipelineValue", pipeline
        );

        Map<String, Object> breakdown = row(
                "byStatus", toLabelValues(statuses),
                "byAgent", toLabelValues(agents)
        );

        return new ReportDtos.Response("sales", "Sales & Revenue Report", range[0], range[1],
                summary, rows, series(series, "Revenue"), breakdown);
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response agents(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<ReportDtos.AgentPerformance> performance = employeeService.performance();
        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> departments = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();

        BigDecimal revenue = BigDecimal.ZERO;
        long totalLeads = 0, convertedLeads = 0, visits = 0, dealsWon = 0;

        for (ReportDtos.AgentPerformance agent : performance) {
            rows.add(row(
                    "employeeCode", agent.employeeCode(),
                    "employeeName", agent.employeeName(),
                    "designation", agent.designation(),
                    "department", agent.department(),
                    "totalLeads", agent.totalLeads(),
                    "convertedLeads", agent.convertedLeads(),
                    "siteVisits", agent.siteVisits(),
                    "dealsWon", agent.dealsWon(),
                    "revenue", agent.revenue(),
                    "conversionRate", agent.conversionRate()
            ));
            increment(departments, agent.department() == null ? "Unassigned" : agent.department());
            revenue = revenue.add(agent.revenue() == null ? BigDecimal.ZERO : agent.revenue());
            totalLeads += agent.totalLeads();
            convertedLeads += agent.convertedLeads();
            visits += agent.siteVisits();
            dealsWon += agent.dealsWon();
            series.merge(agent.employeeName(), agent.revenue() == null ? 0 : agent.revenue().doubleValue(),
                    Double::sum);
        }

        double conversionRate = totalLeads == 0 ? 0
                : BigDecimal.valueOf(convertedLeads * 100.0 / totalLeads).setScale(1, RoundingMode.HALF_UP).doubleValue();

        Map<String, Object> summary = row(
                "totalAgents", performance.size(),
                "totalLeads", totalLeads,
                "convertedLeads", convertedLeads,
                "siteVisits", visits,
                "dealsWon", dealsWon,
                "totalRevenue", revenue,
                "conversionRate", conversionRate
        );

        Map<String, Object> breakdown = row("byDepartment", toLabelValues(departments));
        return new ReportDtos.Response("agents", "Agent Performance Report", range[0], range[1],
                summary, rows, series(series, "Revenue"), breakdown);
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response customers(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<Customer> customers = customerRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(
                startOf(range[0]), endOf(range[1]));

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> statuses = new LinkedHashMap<>();
        Map<String, Long> types = new LinkedHashMap<>();
        Map<String, Long> cities = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();
        BigDecimal totalBudget = BigDecimal.ZERO;
        int active = 0, converted = 0, inactive = 0;

        for (Customer customer : customers) {
            rows.add(row(
                    "customerCode", customer.getCustomerCode(),
                    "fullName", customer.getFullName(),
                    "phone", customer.getPhone(),
                    "email", customer.getEmail(),
                    "city", customer.getCity(),
                    "type", DomainConstants.label(customer.getCustomerType()),
                    "status", DomainConstants.label(customer.getStatus()),
                    "agent", customer.getAssignedAgent() == null ? "Unassigned" : customer.getAssignedAgent().getFullName(),
                    "budget", customer.getBudget(),
                    "createdAt", formatDate(customer.getCreatedAt())
            ));
            increment(statuses, DomainConstants.label(customer.getStatus()));
            increment(types, DomainConstants.label(customer.getCustomerType()));
            increment(cities, customer.getCity());
            if (customer.getBudget() != null) totalBudget = totalBudget.add(customer.getBudget());
            if ("ACTIVE".equals(customer.getStatus())) active++;
            if ("CONVERTED".equals(customer.getStatus())) converted++;
            if ("INACTIVE".equals(customer.getStatus())) inactive++;
            addSeries(series, customer.getCreatedAt(), 1);
        }

        Map<String, Object> summary = row(
                "totalCustomers", customers.size(),
                "active", active,
                "converted", converted,
                "inactive", inactive,
                "totalBudget", totalBudget
        );

        Map<String, Object> breakdown = row(
                "byStatus", toLabelValues(statuses),
                "byType", toLabelValues(types),
                "byCity", toLabelValues(cities)
        );

        return new ReportDtos.Response("customers", "Customer Report", range[0], range[1],
                summary, rows, series(series, "Customers added"), breakdown);
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response siteVisits(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<SiteVisit> visits = siteVisitRepository.findByVisitDateBetweenOrderByVisitDateAsc(
                startOf(range[0]), endOf(range[1]));

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> statuses = new LinkedHashMap<>();
        Map<String, Long> agents = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();
        int scheduled = 0, completed = 0, cancelled = 0, rescheduled = 0;
        double ratingTotal = 0;
        int ratingCount = 0;

        for (SiteVisit visit : visits) {
            rows.add(row(
                    "visitCode", visit.getVisitCode(),
                    "customer", visit.getCustomer() == null ? "" : visit.getCustomer().getFullName(),
                    "property", visit.getProperty() == null ? "" : visit.getProperty().getTitle(),
                    "agent", visit.getAgent() == null ? "Unassigned" : visit.getAgent().getFullName(),
                    "visitDate", formatDateTime(visit.getVisitDate()),
                    "status", DomainConstants.label(visit.getStatus()),
                    "rating", visit.getRating(),
                    "feedback", visit.getFeedback()
            ));
            increment(statuses, DomainConstants.label(visit.getStatus()));
            increment(agents, visit.getAgent() == null ? "Unassigned" : visit.getAgent().getFullName());
            if ("SCHEDULED".equals(visit.getStatus())) scheduled++;
            if ("COMPLETED".equals(visit.getStatus())) completed++;
            if ("CANCELLED".equals(visit.getStatus())) cancelled++;
            if ("RESCHEDULED".equals(visit.getStatus())) rescheduled++;
            if (visit.getRating() != null) {
                ratingTotal += visit.getRating();
                ratingCount++;
            }
            addSeries(series, visit.getVisitDate(), 1);
        }

        Map<String, Object> summary = row(
                "totalVisits", visits.size(),
                "scheduled", scheduled,
                "completed", completed,
                "cancelled", cancelled,
                "rescheduled", rescheduled,
                "averageRating", ratingCount == 0 ? 0
                        : BigDecimal.valueOf(ratingTotal / ratingCount).setScale(1, RoundingMode.HALF_UP).doubleValue()
        );

        Map<String, Object> breakdown = row(
                "byStatus", toLabelValues(statuses),
                "byAgent", toLabelValues(agents)
        );

        return new ReportDtos.Response("site-visits", "Site Visit Report", range[0], range[1],
                summary, rows, series(series, "Site visits"), breakdown);
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response followUps(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<FollowUp> followUps = followUpRepository.findByFollowUpDateBetweenOrderByFollowUpDateAsc(
                startOf(range[0]), endOf(range[1]));

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> statuses = new LinkedHashMap<>();
        Map<String, Long> types = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();
        int pending = 0, inProgress = 0, completed = 0, cancelled = 0, overdue = 0;
        LocalDateTime now = LocalDateTime.now();

        for (FollowUp followUp : followUps) {
            boolean isOverdue = followUp.getFollowUpDate() != null && followUp.getFollowUpDate().isBefore(now)
                    && List.of("PENDING", "IN_PROGRESS").contains(followUp.getStatus());
            if (isOverdue) overdue++;
            rows.add(row(
                    "title", followUp.getTitle(),
                    "lead", followUp.getLead() == null ? "" : followUp.getLead().getLeadCode(),
                    "customer", followUp.getCustomer() == null ? "" : followUp.getCustomer().getFullName(),
                    "assignedTo", followUp.getAssignedTo() == null ? "Unassigned" : followUp.getAssignedTo().getFullName(),
                    "followUpDate", formatDateTime(followUp.getFollowUpDate()),
                    "type", DomainConstants.label(followUp.getFollowUpType()),
                    "status", DomainConstants.label(followUp.getStatus()),
                    "overdue", isOverdue,
                    "outcome", followUp.getOutcome()
            ));
            increment(statuses, DomainConstants.label(followUp.getStatus()));
            increment(types, DomainConstants.label(followUp.getFollowUpType()));
            if ("PENDING".equals(followUp.getStatus())) pending++;
            if ("IN_PROGRESS".equals(followUp.getStatus())) inProgress++;
            if ("COMPLETED".equals(followUp.getStatus())) completed++;
            if ("CANCELLED".equals(followUp.getStatus())) cancelled++;
            addSeries(series, followUp.getFollowUpDate(), 1);
        }

        Map<String, Object> summary = row(
                "totalFollowUps", followUps.size(),
                "pending", pending,
                "inProgress", inProgress,
                "completed", completed,
                "cancelled", cancelled,
                "overdue", overdue
        );

        Map<String, Object> breakdown = row(
                "byStatus", toLabelValues(statuses),
                "byType", toLabelValues(types)
        );

        return new ReportDtos.Response("follow-ups", "Follow-up Report", range[0], range[1],
                summary, rows, series(series, "Follow-ups"), breakdown);
    }

    @Transactional(readOnly = true)
    public ReportDtos.Response tasks(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        List<Task> tasks = taskRepository.findByDueDateBetweenOrderByDueDateAsc(
                startOf(range[0]), endOf(range[1]));

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Long> statuses = new LinkedHashMap<>();
        Map<String, Long> priorities = new LinkedHashMap<>();
        Map<String, Long> agents = new LinkedHashMap<>();
        Map<String, Double> series = new TreeMap<>();
        int pending = 0, inProgress = 0, completed = 0, cancelled = 0, overdue = 0;
        LocalDateTime now = LocalDateTime.now();

        for (Task task : tasks) {
            boolean isOverdue = task.getDueDate() != null && task.getDueDate().isBefore(now)
                    && List.of("PENDING", "IN_PROGRESS").contains(task.getStatus());
            if (isOverdue) overdue++;
            rows.add(row(
                    "title", task.getTitle(),
                    "assignedTo", task.getAssignedTo() == null ? "Unassigned" : task.getAssignedTo().getFullName(),
                    "dueDate", formatDateTime(task.getDueDate()),
                    "priority", DomainConstants.label(task.getPriority()),
                    "status", DomainConstants.label(task.getStatus()),
                    "overdue", isOverdue
            ));
            increment(statuses, DomainConstants.label(task.getStatus()));
            increment(priorities, DomainConstants.label(task.getPriority()));
            increment(agents, task.getAssignedTo() == null ? "Unassigned" : task.getAssignedTo().getFullName());
            if ("PENDING".equals(task.getStatus())) pending++;
            if ("IN_PROGRESS".equals(task.getStatus())) inProgress++;
            if ("COMPLETED".equals(task.getStatus())) completed++;
            if ("CANCELLED".equals(task.getStatus())) cancelled++;
            addSeries(series, task.getDueDate(), 1);
        }

        Map<String, Object> summary = row(
                "totalTasks", tasks.size(),
                "pending", pending,
                "inProgress", inProgress,
                "completed", completed,
                "cancelled", cancelled,
                "overdue", overdue
        );

        Map<String, Object> breakdown = row(
                "byStatus", toLabelValues(statuses),
                "byPriority", toLabelValues(priorities),
                "byAgent", toLabelValues(agents)
        );

        return new ReportDtos.Response("tasks", "Task Report", range[0], range[1],
                summary, rows, series(series, "Tasks"), breakdown);
    }

    private BigDecimal collectedFor(Deal deal) {
        BigDecimal collected = BigDecimal.ZERO;
        for (DealTransaction transaction : deal.getTransactions()) {
            if (transaction.getAmount() == null) continue;
            collected = "REFUND".equals(transaction.getTransactionType())
                    ? collected.subtract(transaction.getAmount())
                    : collected.add(transaction.getAmount());
        }
        return collected;
    }

    private LocalDate[] range(LocalDate from, LocalDate to) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        if (start.isAfter(end)) {
            throw new BadRequestException("The start date must be before the end date");
        }
        return new LocalDate[]{start, end};
    }

    private LocalDateTime startOf(LocalDate date) {
        return date.atStartOfDay();
    }

    private LocalDateTime endOf(LocalDate date) {
        return date.atTime(LocalTime.MAX);
    }

    private void increment(Map<String, Long> map, String key) {
        if (key == null || key.isBlank()) return;
        map.merge(key, 1L, Long::sum);
    }

    private void addSeries(Map<String, Double> series, LocalDateTime when, double amount) {
        if (when == null) return;
        series.merge(when.format(MONTH_KEY), amount, Double::sum);
    }

    private List<Map<String, Object>> series(Map<String, Double> data, String label) {
        List<Map<String, Object>> points = new ArrayList<>();
        for (Map.Entry<String, Double> entry : data.entrySet()) {
            String monthLabel;
            try {
                monthLabel = LocalDate.parse(entry.getKey() + "-01").format(MONTH_LABEL);
            } catch (Exception ex) {
                monthLabel = entry.getKey();
            }
            points.add(row("label", monthLabel, "value", entry.getValue(), "series", label));
        }
        return points;
    }

    private List<Map<String, Object>> toLabelValues(Map<String, Long> data) {
        List<Map<String, Object>> items = new ArrayList<>();
        data.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .forEach(entry -> items.add(row("label", entry.getKey(), "value", entry.getValue())));
        return items;
    }

    private Map<String, Object> row(Object... keyValues) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i + 1 < keyValues.length; i += 2) {
            map.put(String.valueOf(keyValues[i]), keyValues[i + 1]);
        }
        return map;
    }

    private String formatDate(LocalDateTime value) {
        return value == null ? "" : value.format(DATE_LABEL);
    }

    private String formatDate(LocalDate value) {
        return value == null ? "" : value.format(DATE_LABEL);
    }

    private String formatDateTime(LocalDateTime value) {
        return value == null ? "" : value.format(DATE_TIME_LABEL);
    }
}
