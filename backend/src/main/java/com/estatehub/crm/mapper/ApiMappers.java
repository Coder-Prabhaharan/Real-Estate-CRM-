package com.estatehub.crm.mapper;

import com.estatehub.crm.dto.ActivityDtos;
import com.estatehub.crm.dto.CustomerDtos;
import com.estatehub.crm.dto.DealDtos;
import com.estatehub.crm.dto.EmployeeDtos;
import com.estatehub.crm.dto.FollowUpDtos;
import com.estatehub.crm.dto.LeadDtos;
import com.estatehub.crm.dto.NotificationDtos;
import com.estatehub.crm.dto.PropertyDtos;
import com.estatehub.crm.dto.ReportDtos;
import com.estatehub.crm.dto.SiteVisitDtos;
import com.estatehub.crm.dto.TaskDtos;
import com.estatehub.crm.entity.ActivityLog;
import com.estatehub.crm.entity.Customer;
import com.estatehub.crm.entity.Deal;
import com.estatehub.crm.entity.DealTransaction;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.FollowUp;
import com.estatehub.crm.entity.Lead;
import com.estatehub.crm.entity.Notification;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.entity.SiteVisit;
import com.estatehub.crm.entity.Task;
import com.estatehub.crm.util.TimeUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public final class ApiMappers {

    private ApiMappers() {
    }

    public static PropertyDtos.Response toProperty(Property property, String createdByName) {
        List<PropertyDtos.ImageResponse> images = property.getImages().stream()
                .map(image -> new PropertyDtos.ImageResponse(image.getId(), image.getImageUrl(), image.isPrimary()))
                .toList();
        String primary = images.stream()
                .filter(PropertyDtos.ImageResponse::isPrimary)
                .map(PropertyDtos.ImageResponse::imageUrl)
                .findFirst()
                .orElse(images.isEmpty() ? null : images.get(0).imageUrl());

        return new PropertyDtos.Response(
                property.getId(),
                property.getPropertyCode(),
                property.getTitle(),
                property.getPropertyType(),
                com.estatehub.crm.common.DomainConstants.label(property.getPropertyType()),
                property.getListingType(),
                property.getDescription(),
                property.getPrice(),
                property.getNegotiablePrice(),
                property.getBedrooms(),
                property.getBathrooms(),
                property.getBuiltUpArea(),
                property.getLandArea(),
                property.getFacingDirection(),
                property.getPropertyAge(),
                property.getFurnishingStatus(),
                property.getAddress(),
                property.getCity(),
                property.getState(),
                property.getPincode(),
                property.getGoogleMapsLocation(),
                property.getStatus(),
                primary,
                images,
                createdByName,
                property.getCreatedAt(),
                property.getUpdatedAt()
        );
    }

    public static LeadDtos.Response toLead(Lead lead, boolean hasCustomer, String createdByName) {
        return new LeadDtos.Response(
                lead.getId(),
                lead.getLeadCode(),
                lead.getCustomerName(),
                lead.getEmail(),
                lead.getPhone(),
                lead.getAlternativePhone(),
                lead.getInterestedProperty() == null ? null : lead.getInterestedProperty().getId(),
                lead.getInterestedProperty() == null ? null : lead.getInterestedProperty().getTitle(),
                lead.getPropertyType(),
                lead.getBudget(),
                lead.getPreferredLocation(),
                lead.getLeadSource(),
                lead.getAssignedAgent() == null ? null : lead.getAssignedAgent().getId(),
                lead.getAssignedAgent() == null ? null : lead.getAssignedAgent().getFullName(),
                lead.getStatus(),
                lead.getPriority(),
                lead.getFollowUpDate(),
                lead.getNotes(),
                createdByName,
                hasCustomer,
                lead.getCreatedAt(),
                lead.getUpdatedAt()
        );
    }

    public static CustomerDtos.Response toCustomer(Customer customer, long dealCount, long visitCount) {
        return new CustomerDtos.Response(
                customer.getId(),
                customer.getCustomerCode(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getPhone(),
                customer.getAddress(),
                customer.getCity(),
                customer.getCustomerType(),
                customer.getInterestedProperty() == null ? null : customer.getInterestedProperty().getId(),
                customer.getInterestedProperty() == null ? null : customer.getInterestedProperty().getTitle(),
                customer.getBudget(),
                customer.getAssignedAgent() == null ? null : customer.getAssignedAgent().getId(),
                customer.getAssignedAgent() == null ? null : customer.getAssignedAgent().getFullName(),
                customer.getStatus(),
                customer.getNotes(),
                customer.getLead() == null ? null : customer.getLead().getId(),
                customer.getLead() == null ? null : customer.getLead().getLeadCode(),
                dealCount,
                visitCount,
                customer.getCreatedAt(),
                customer.getUpdatedAt()
        );
    }

    public static EmployeeDtos.Response toEmployee(Employee employee, long assignedLeads, long convertedLeads,
                                                   long activeDeals, long closedDeals, BigDecimal revenue) {
        return new EmployeeDtos.Response(
                employee.getId(),
                employee.getEmployeeCode(),
                employee.getFullName(),
                employee.getEmail(),
                employee.getPhone(),
                employee.getDesignation(),
                employee.getDepartment(),
                employee.getDateOfBirth(),
                employee.getDateOfJoining(),
                employee.getAddress(),
                employee.getSalary(),
                employee.getStatus(),
                employee.getUser() == null ? null : employee.getUser().getId(),
                employee.getUser() == null ? null : employee.getUser().getRole().getName(),
                assignedLeads,
                convertedLeads,
                activeDeals,
                closedDeals,
                revenue,
                employee.getCreatedAt()
        );
    }

    public static FollowUpDtos.Response toFollowUp(FollowUp followUp) {
        boolean overdue = followUp.getFollowUpDate() != null
                && followUp.getFollowUpDate().isBefore(LocalDateTime.now())
                && List.of("PENDING", "IN_PROGRESS").contains(followUp.getStatus());

        return new FollowUpDtos.Response(
                followUp.getId(),
                followUp.getTitle(),
                followUp.getDescription(),
                followUp.getLead() == null ? null : followUp.getLead().getId(),
                followUp.getLead() == null ? null : followUp.getLead().getLeadCode(),
                followUp.getLead() == null ? null : followUp.getLead().getCustomerName(),
                followUp.getCustomer() == null ? null : followUp.getCustomer().getId(),
                followUp.getCustomer() == null ? null : followUp.getCustomer().getFullName(),
                followUp.getProperty() == null ? null : followUp.getProperty().getId(),
                followUp.getProperty() == null ? null : followUp.getProperty().getTitle(),
                followUp.getAssignedTo() == null ? null : followUp.getAssignedTo().getId(),
                followUp.getAssignedTo() == null ? null : followUp.getAssignedTo().getFullName(),
                followUp.getFollowUpDate(),
                followUp.getFollowUpType(),
                followUp.getStatus(),
                followUp.isReminder(),
                followUp.getOutcome(),
                overdue,
                followUp.getCreatedAt()
        );
    }

    public static TaskDtos.Response toTask(Task task) {
        boolean overdue = task.getDueDate() != null
                && task.getDueDate().isBefore(LocalDateTime.now())
                && List.of("PENDING", "IN_PROGRESS").contains(task.getStatus());
        return new TaskDtos.Response(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getAssignedTo() == null ? null : task.getAssignedTo().getId(),
                task.getAssignedTo() == null ? null : task.getAssignedTo().getFullName(),
                task.getDueDate(),
                task.getPriority(),
                task.getStatus(),
                overdue,
                task.getCreatedBy() == null ? null : "User #" + task.getCreatedBy(),
                task.getCreatedAt()
        );
    }

    public static SiteVisitDtos.Response toSiteVisit(SiteVisit visit) {
        return new SiteVisitDtos.Response(
                visit.getId(),
                visit.getVisitCode(),
                visit.getCustomer().getId(),
                visit.getCustomer().getFullName(),
                visit.getCustomer().getPhone(),
                visit.getProperty().getId(),
                visit.getProperty().getTitle(),
                visit.getProperty().getPropertyCode(),
                visit.getAgent() == null ? null : visit.getAgent().getId(),
                visit.getAgent() == null ? null : visit.getAgent().getFullName(),
                visit.getVisitDate(),
                visit.getRemarks(),
                visit.getStatus(),
                visit.getFeedback(),
                visit.getRating(),
                visit.getCreatedAt()
        );
    }

    public static DealDtos.TransactionResponse toTransaction(DealTransaction transaction) {
        return new DealDtos.TransactionResponse(
                transaction.getId(),
                transaction.getAmount(),
                transaction.getTransactionType(),
                transaction.getPaymentMode(),
                transaction.getTransactionDate(),
                transaction.getReferenceNo(),
                transaction.getNotes(),
                transaction.getCreatedAt()
        );
    }

    public static DealDtos.Response toDeal(Deal deal, boolean includeTransactions) {
        List<DealDtos.TransactionResponse> transactions = includeTransactions
                ? deal.getTransactions().stream().sorted(Comparator.comparing(DealTransaction::getTransactionDate).reversed())
                    .map(ApiMappers::toTransaction).toList()
                : List.of();

        BigDecimal collected = deal.getTransactions().stream()
                .map(transaction -> "REFUND".equals(transaction.getTransactionType())
                        ? transaction.getAmount().negate()
                        : transaction.getAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new DealDtos.Response(
                deal.getId(),
                deal.getDealCode(),
                deal.getTitle(),
                deal.getCustomer().getId(),
                deal.getCustomer().getFullName(),
                deal.getProperty().getId(),
                deal.getProperty().getTitle(),
                deal.getAgent() == null ? null : deal.getAgent().getId(),
                deal.getAgent() == null ? null : deal.getAgent().getFullName(),
                deal.getDealValue(),
                deal.getAdvancePayment(),
                deal.getRemainingAmount(),
                collected,
                deal.getStatus(),
                deal.getExpectedCloseDate(),
                deal.getClosedDate(),
                deal.getNotes(),
                transactions,
                null,
                deal.getCreatedAt(),
                deal.getUpdatedAt()
        );
    }

    public static NotificationDtos.Response toNotification(Notification notification) {
        return new NotificationDtos.Response(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getType(),
                notification.getReferenceType(),
                notification.getReferenceId(),
                notification.isRead(),
                TimeUtils.timeAgo(notification.getCreatedAt()),
                notification.getCreatedAt()
        );
    }

    public static ActivityDtos.Response toActivity(ActivityLog log) {
        return new ActivityDtos.Response(
                log.getId(),
                log.getUser() == null ? "System" : log.getUser().getFullName(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDescription(),
                log.getIpAddress(),
                log.getCreatedAt()
        );
    }

    public static ReportDtos.AgentPerformance toAgentPerformance(Object[] row) {
        long totalLeads = row[2] == null ? 0 : ((Number) row[2]).longValue();
        long convertedLeads = row[3] == null ? 0 : ((Number) row[3]).longValue();
        BigDecimal revenue = row[6] == null ? BigDecimal.ZERO : new BigDecimal(row[6].toString());
        return new ReportDtos.AgentPerformance(
                ((Number) row[0]).longValue(),
                null,
                (String) row[1],
                null,
                null,
                totalLeads,
                convertedLeads,
                row[4] == null ? 0 : ((Number) row[4]).longValue(),
                row[5] == null ? 0 : ((Number) row[5]).longValue(),
                revenue,
                totalLeads == 0 ? 0 : Math.round((convertedLeads * 10000.0) / totalLeads) / 100.0
        );
    }
}
