package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.SiteVisitDtos;
import com.estatehub.crm.entity.Customer;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.entity.SiteVisit;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.repository.SiteVisitRepository;
import com.estatehub.crm.security.CurrentUserService;
import com.estatehub.crm.util.TimeUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;
import java.util.function.Function;

@Service
public class SiteVisitService {

    private static final Set<String> SORTABLE = Set.of("visitDate", "createdAt", "status", "visitCode");

    private final SiteVisitRepository siteVisitRepository;
    private final CustomerRepository customerRepository;
    private final PropertyRepository propertyRepository;
    private final EmployeeRepository employeeRepository;
    private final CurrentUserService currentUserService;
    private final CodeGenerator codeGenerator;
    private final NotificationService notificationService;
    private final ActivityLogService activityLogService;

    public SiteVisitService(SiteVisitRepository siteVisitRepository, CustomerRepository customerRepository,
                            PropertyRepository propertyRepository, EmployeeRepository employeeRepository,
                            CurrentUserService currentUserService, CodeGenerator codeGenerator,
                            NotificationService notificationService, ActivityLogService activityLogService) {
        this.siteVisitRepository = siteVisitRepository;
        this.customerRepository = customerRepository;
        this.propertyRepository = propertyRepository;
        this.employeeRepository = employeeRepository;
        this.currentUserService = currentUserService;
        this.codeGenerator = codeGenerator;
        this.notificationService = notificationService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<SiteVisitDtos.Response> list(String q, String status, Long agentId,
                                                     LocalDate from, LocalDate to, int page, int size,
                                                     String sortBy, String direction) {
        Long scopedAgent = resolveAgentScope(agentId);
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        Page<SiteVisit> result = siteVisitRepository.search(blankToNull(q), blankToNull(status), scopedAgent,
                from == null ? null : from.atStartOfDay(),
                to == null ? null : to.atTime(LocalTime.MAX),
                pageable);
        Page<SiteVisitDtos.Response> mapped = result.map(ApiMappers::toSiteVisit);
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public SiteVisitDtos.Response get(Long id) {
        SiteVisit visit = findVisit(id);
        assertCanView(visit);
        return ApiMappers.toSiteVisit(visit);
    }

    @Transactional
    public SiteVisitDtos.Response create(SiteVisitDtos.Request request) {
        Property property = propertyRepository.findById(request.propertyId())
                .orElseThrow(() -> new ResourceNotFoundException("Property", request.propertyId()));
        if ("INACTIVE".equals(property.getStatus())) {
            throw new BadRequestException("Site visits cannot be scheduled for an inactive property");
        }

        SiteVisit visit = new SiteVisit();
        visit.setVisitCode(codeGenerator.nextVisitCode());
        visit.setCreatedBy(currentUserService.getCurrentUserId());
        apply(visit, request);

        if (currentUserService.hasRole("SALES_AGENT")) {
            visit.setAgent(employeeRepository.findById(requireOwnEmployeeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee profile not linked")));
        }

        visit = siteVisitRepository.save(visit);
        notifyAgent(visit, true);
        activityLogService.log("CREATE", "SITE_VISIT", visit.getId(),
                "Scheduled site visit " + visit.getVisitCode() + " for " + visit.getCustomer().getFullName() + ".");
        return ApiMappers.toSiteVisit(visit);
    }

    @Transactional
    public SiteVisitDtos.Response update(Long id, SiteVisitDtos.Request request) {
        SiteVisit visit = findVisit(id);
        assertCanView(visit);
        Employee previousAgent = visit.getAgent();
        apply(visit, request);
        if (currentUserService.hasRole("SALES_AGENT")) {
            visit.setAgent(previousAgent);
        }
        siteVisitRepository.save(visit);
        if (!sameAgent(previousAgent, visit.getAgent())) {
            notifyAgent(visit, false);
        }
        activityLogService.log("UPDATE", "SITE_VISIT", visit.getId(),
                "Updated site visit " + visit.getVisitCode() + ".");
        return ApiMappers.toSiteVisit(visit);
    }

    @Transactional
    public SiteVisitDtos.Response updateStatus(Long id, SiteVisitDtos.StatusRequest request) {
        SiteVisit visit = findVisit(id);
        assertCanView(visit);
        visit.setStatus(request.status());
        if (request.feedback() != null) visit.setFeedback(request.feedback());
        if (request.rating() != null) visit.setRating(request.rating());
        siteVisitRepository.save(visit);
        activityLogService.log("STATUS_CHANGE", "SITE_VISIT", visit.getId(),
                "Site visit " + visit.getVisitCode() + " marked " + request.status() + ".");
        return ApiMappers.toSiteVisit(visit);
    }

    @Transactional
    public void delete(Long id) {
        SiteVisit visit = findVisit(id);
        assertCanView(visit);
        siteVisitRepository.delete(visit);
        activityLogService.log("DELETE", "SITE_VISIT", id, "Deleted site visit " + visit.getVisitCode() + ".");
    }

    private void apply(SiteVisit visit, SiteVisitDtos.Request request) {
        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer", request.customerId()));
        Property property = propertyRepository.findById(request.propertyId())
                .orElseThrow(() -> new ResourceNotFoundException("Property", request.propertyId()));

        visit.setCustomer(customer);
        visit.setProperty(property);
        visit.setVisitDate(request.visitDate());
        visit.setRemarks(request.remarks());
        visit.setStatus(request.status() == null ? "SCHEDULED" : request.status());
        visit.setFeedback(request.feedback());
        visit.setRating(request.rating());

        if (request.agentId() != null) {
            visit.setAgent(employeeRepository.findById(request.agentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", request.agentId())));
        } else if (visit.getAgent() == null && customer.getAssignedAgent() != null) {
            visit.setAgent(customer.getAssignedAgent());
        }
    }

    private void notifyAgent(SiteVisit visit, boolean created) {
        if (visit.getAgent() == null || visit.getAgent().getUser() == null) return;
        if (visit.getAgent().getUser().getId().equals(currentUserService.getCurrentUserId())) return;
        notificationService.notifyUser(visit.getAgent().getUser(),
                created ? "Site visit scheduled" : "Site visit updated",
                visit.getCustomer().getFullName() + " will visit " + visit.getProperty().getTitle()
                        + " on " + TimeUtils.formatDateTime(visit.getVisitDate()) + ".",
                "SITE_VISIT", "SITE_VISIT", visit.getId());
    }

    private boolean sameAgent(Employee a, Employee b) {
        if (a == null && b == null) return true;
        if (a == null || b == null) return false;
        return a.getId().equals(b.getId());
    }

    private SiteVisit findVisit(Long id) {
        return siteVisitRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Site visit", id));
    }

    private void assertCanView(SiteVisit visit) {
        if (!currentUserService.hasRole("SALES_AGENT")) return;
        Long ownId = requireOwnEmployeeId();
        if (visit.getAgent() == null || !visit.getAgent().getId().equals(ownId)) {
            throw new AccessDeniedException("This site visit is not assigned to you");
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
        String field = sortBy == null || !SORTABLE.contains(sortBy) ? "visitDate" : sortBy;
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(dir, field));
    }
}
