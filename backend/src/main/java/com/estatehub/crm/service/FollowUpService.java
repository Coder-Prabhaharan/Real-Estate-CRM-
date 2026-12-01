package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.FollowUpDtos;
import com.estatehub.crm.entity.Customer;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.FollowUp;
import com.estatehub.crm.entity.Lead;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.FollowUpRepository;
import com.estatehub.crm.repository.LeadRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.security.CurrentUserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

@Service
public class FollowUpService {

    private static final Set<String> SORTABLE = Set.of("followUpDate", "createdAt", "title", "status");

    private final FollowUpRepository followUpRepository;
    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final PropertyRepository propertyRepository;
    private final EmployeeRepository employeeRepository;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;
    private final ActivityLogService activityLogService;

    public FollowUpService(FollowUpRepository followUpRepository, LeadRepository leadRepository,
                           CustomerRepository customerRepository, PropertyRepository propertyRepository,
                           EmployeeRepository employeeRepository, CurrentUserService currentUserService,
                           NotificationService notificationService, ActivityLogService activityLogService) {
        this.followUpRepository = followUpRepository;
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.propertyRepository = propertyRepository;
        this.employeeRepository = employeeRepository;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<FollowUpDtos.Response> list(String q, String status, String type, Long agentId,
                                                    LocalDate from, LocalDate to, int page, int size,
                                                    String sortBy, String direction) {
        Long scopedAgent = resolveAgentScope(agentId);
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        Page<FollowUp> result = followUpRepository.search(blankToNull(q), blankToNull(status), blankToNull(type),
                scopedAgent,
                from == null ? null : from.atStartOfDay(),
                to == null ? null : to.atTime(LocalTime.MAX),
                pageable);
        Page<FollowUpDtos.Response> mapped = result.map(ApiMappers::toFollowUp);
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public List<FollowUpDtos.Response> calendar(LocalDate from, LocalDate to) {
        LocalDate start = from == null ? LocalDate.now().withDayOfMonth(1) : from;
        LocalDate end = to == null ? start.plusMonths(1).minusDays(1) : to;
        List<FollowUp> items;
        if (currentUserService.hasRole("SALES_AGENT")) {
            Long ownId = requireOwnEmployeeId();
            items = followUpRepository.findByAssignedToIdAndFollowUpDateBetweenOrderByFollowUpDateAsc(
                    ownId, start.atStartOfDay(), end.atTime(LocalTime.MAX));
        } else {
            items = followUpRepository.findByFollowUpDateBetweenOrderByFollowUpDateAsc(
                    start.atStartOfDay(), end.atTime(LocalTime.MAX));
        }
        return items.stream().map(ApiMappers::toFollowUp).toList();
    }

    @Transactional(readOnly = true)
    public FollowUpDtos.Response get(Long id) {
        FollowUp followUp = findFollowUp(id);
        assertCanView(followUp);
        return ApiMappers.toFollowUp(followUp);
    }

    @Transactional
    public FollowUpDtos.Response create(FollowUpDtos.Request request) {
        FollowUp followUp = new FollowUp();
        followUp.setCreatedBy(currentUserService.getCurrentUserId());
        apply(followUp, request);

        if (currentUserService.hasRole("SALES_AGENT")) {
            followUp.setAssignedTo(employeeRepository.findById(requireOwnEmployeeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee profile not linked")));
        }

        followUp = followUpRepository.save(followUp);
        syncLeadFollowUpDate(followUp);
        notifyAssignment(followUp, true);
        activityLogService.log("CREATE", "FOLLOW_UP", followUp.getId(),
                "Scheduled follow-up: " + followUp.getTitle() + ".");
        return ApiMappers.toFollowUp(followUp);
    }

    @Transactional
    public FollowUpDtos.Response update(Long id, FollowUpDtos.Request request) {
        FollowUp followUp = findFollowUp(id);
        assertCanView(followUp);
        Employee previousAgent = followUp.getAssignedTo();
        apply(followUp, request);
        if (currentUserService.hasRole("SALES_AGENT")) {
            followUp.setAssignedTo(previousAgent);
        }
        followUpRepository.save(followUp);
        syncLeadFollowUpDate(followUp);
        if (!sameAgent(previousAgent, followUp.getAssignedTo())) {
            notifyAssignment(followUp, false);
        }
        activityLogService.log("UPDATE", "FOLLOW_UP", followUp.getId(),
                "Updated follow-up: " + followUp.getTitle() + ".");
        return ApiMappers.toFollowUp(followUp);
    }

    @Transactional
    public FollowUpDtos.Response updateStatus(Long id, FollowUpDtos.StatusRequest request) {
        FollowUp followUp = findFollowUp(id);
        assertCanView(followUp);
        followUp.setStatus(request.status());
        followUp.setOutcome(request.outcome());
        followUpRepository.save(followUp);
        activityLogService.log("STATUS_CHANGE", "FOLLOW_UP", followUp.getId(),
                "Follow-up '" + followUp.getTitle() + "' marked " + request.status() + ".");
        return ApiMappers.toFollowUp(followUp);
    }

    @Transactional
    public void delete(Long id) {
        FollowUp followUp = findFollowUp(id);
        assertCanView(followUp);
        followUpRepository.delete(followUp);
        activityLogService.log("DELETE", "FOLLOW_UP", id, "Deleted follow-up '" + followUp.getTitle() + "'.");
    }

    private void apply(FollowUp followUp, FollowUpDtos.Request request) {
        followUp.setTitle(request.title().trim());
        followUp.setDescription(request.description());
        followUp.setFollowUpDate(request.followUpDate());
        followUp.setFollowUpType(request.followUpType() == null ? "CALL" : request.followUpType());
        followUp.setStatus(request.status() == null ? "PENDING" : request.status());
        followUp.setReminder(request.reminder() == null || request.reminder());
        followUp.setOutcome(request.outcome());

        followUp.setLead(request.leadId() == null ? null : leadRepository.findById(request.leadId())
                .orElseThrow(() -> new ResourceNotFoundException("Lead", request.leadId())));
        followUp.setCustomer(request.customerId() == null ? null : customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer", request.customerId())));
        followUp.setProperty(request.propertyId() == null ? null : propertyRepository.findById(request.propertyId())
                .orElseThrow(() -> new ResourceNotFoundException("Property", request.propertyId())));

        if (followUp.getLead() != null && followUp.getCustomer() == null) {
            customerRepository.findByLeadId(followUp.getLead().getId()).ifPresent(followUp::setCustomer);
        }

        if (request.assignedToId() != null) {
            Employee agent = employeeRepository.findById(request.assignedToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", request.assignedToId()));
            followUp.setAssignedTo(agent);
        } else if (followUp.getLead() != null && followUp.getLead().getAssignedAgent() != null) {
            followUp.setAssignedTo(followUp.getLead().getAssignedAgent());
        }
    }

    private void syncLeadFollowUpDate(FollowUp followUp) {
        if (followUp.getLead() == null) return;
        Lead lead = followUp.getLead();
        if (List.of("PENDING", "IN_PROGRESS").contains(followUp.getStatus())) {
            lead.setFollowUpDate(followUp.getFollowUpDate().toLocalDate());
            leadRepository.save(lead);
        }
    }

    private void notifyAssignment(FollowUp followUp, boolean created) {
        if (followUp.getAssignedTo() == null || followUp.getAssignedTo().getUser() == null) return;
        if (followUp.getAssignedTo().getUser().getId().equals(currentUserService.getCurrentUserId())) return;
        notificationService.notifyUser(followUp.getAssignedTo().getUser(),
                created ? "New follow-up assigned" : "Follow-up reassigned",
                followUp.getTitle() + " is due on " + com.estatehub.crm.util.TimeUtils.formatDateTime(followUp.getFollowUpDate()) + ".",
                "FOLLOW_UP", "FOLLOW_UP", followUp.getId());
    }

    private boolean sameAgent(Employee a, Employee b) {
        if (a == null && b == null) return true;
        if (a == null || b == null) return false;
        return a.getId().equals(b.getId());
    }

    private FollowUp findFollowUp(Long id) {
        return followUpRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Follow-up", id));
    }

    private void assertCanView(FollowUp followUp) {
        if (!currentUserService.hasRole("SALES_AGENT")) return;
        Long ownId = requireOwnEmployeeId();
        if (followUp.getAssignedTo() == null || !followUp.getAssignedTo().getId().equals(ownId)) {
            throw new AccessDeniedException("This follow-up is not assigned to you");
        }
    }

    private Long requireOwnEmployeeId() {
        Long id = currentUserService.getCurrentEmployeeId();
        if (id == null) throw new BadRequestException("Your account is not linked to an employee profile");
        return id;
    }

    private Long resolveAgentScope(Long requestedAgentId) {
        if (currentUserService.hasRole("SALES_AGENT")) {
            return requireOwnEmployeeId();
        }
        return requestedAgentId;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Pageable pageRequest(int page, int size, String sortBy, String direction) {
        String field = sortBy == null || !SORTABLE.contains(sortBy) ? "followUpDate" : sortBy;
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(dir, field));
    }
}
