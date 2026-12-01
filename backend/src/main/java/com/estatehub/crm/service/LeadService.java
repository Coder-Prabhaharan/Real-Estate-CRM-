package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.CustomerDtos;
import com.estatehub.crm.dto.FollowUpDtos;
import com.estatehub.crm.dto.LeadDtos;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.Lead;
import com.estatehub.crm.entity.LeadHistory;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.entity.User;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.FollowUpRepository;
import com.estatehub.crm.repository.LeadRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.repository.UserRepository;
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
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class LeadService {

    private static final Set<String> SORTABLE = Set.of(
            "createdAt", "updatedAt", "customerName", "budget", "status", "priority", "followUpDate");

    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final PropertyRepository propertyRepository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final FollowUpRepository followUpRepository;
    private final CurrentUserService currentUserService;
    private final CodeGenerator codeGenerator;
    private final NotificationService notificationService;
    private final ActivityLogService activityLogService;
    private final CustomerService customerService;

    public LeadService(LeadRepository leadRepository, CustomerRepository customerRepository,
                       PropertyRepository propertyRepository, EmployeeRepository employeeRepository,
                       UserRepository userRepository, FollowUpRepository followUpRepository,
                       CurrentUserService currentUserService, CodeGenerator codeGenerator,
                       NotificationService notificationService, ActivityLogService activityLogService,
                       CustomerService customerService) {
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.propertyRepository = propertyRepository;
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.followUpRepository = followUpRepository;
        this.currentUserService = currentUserService;
        this.codeGenerator = codeGenerator;
        this.notificationService = notificationService;
        this.activityLogService = activityLogService;
        this.customerService = customerService;
    }

    @Transactional(readOnly = true)
    public PageResponse<LeadDtos.Response> list(String q, String status, String source, String priority,
                                                Long agentId, String type, LocalDate from, LocalDate to,
                                                int page, int size, String sortBy, String direction) {
        Long scopedAgent = resolveAgentScope(agentId);
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        LocalDateTime fromTime = from == null ? null : from.atStartOfDay();
        LocalDateTime toTime = to == null ? null : to.atTime(LocalTime.MAX);

        Page<Lead> result = leadRepository.search(blankToNull(q), blankToNull(status), blankToNull(source),
                blankToNull(priority), scopedAgent, blankToNull(type), fromTime, toTime, pageable);

        Map<Long, String> userNames = resolveUserNames(result.getContent());
        Page<LeadDtos.Response> mapped = result.map(lead -> ApiMappers.toLead(lead,
                customerRepository.existsByLeadId(lead.getId()), userNames.get(lead.getCreatedBy())));
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public LeadDtos.DetailResponse get(Long id) {
        Lead lead = findLead(id);
        assertCanView(lead);

        List<LeadDtos.HistoryResponse> history = lead.getHistory().stream()
                .map(item -> new LeadDtos.HistoryResponse(item.getId(), item.getStatus(), item.getRemarks(),
                        item.getChangedBy() == null ? null : item.getChangedBy().getFullName(), item.getCreatedAt()))
                .toList();

        List<FollowUpDtos.Response> followUps = followUpRepository.findByLeadIdOrderByFollowUpDateDesc(id)
                .stream().map(ApiMappers::toFollowUp).toList();

        String createdByName = lead.getCreatedBy() == null ? null
                : userRepository.findById(lead.getCreatedBy()).map(User::getFullName).orElse(null);

        return new LeadDtos.DetailResponse(
                ApiMappers.toLead(lead, customerRepository.existsByLeadId(id), createdByName),
                history,
                followUps);
    }

    @Transactional
    public LeadDtos.Response create(LeadDtos.Request request) {
        Lead lead = new Lead();
        lead.setLeadCode(codeGenerator.nextLeadCode());
        lead.setCreatedBy(currentUserService.getCurrentUserId());
        apply(lead, request);

        if (currentUserService.hasRole("SALES_AGENT")) {
            Long ownEmployeeId = currentUserService.getCurrentEmployeeId();
            if (ownEmployeeId == null) {
                throw new BadRequestException("Your account is not linked to an employee profile");
            }
            lead.setAssignedAgent(employeeRepository.findById(ownEmployeeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", ownEmployeeId)));
        }

        lead.getHistory().add(new LeadHistory(lead, lead.getStatus(), "Lead created with status " + lead.getStatus(),
                currentUserService.getCurrentUser()));
        lead = leadRepository.save(lead);

        activityLogService.log("CREATE", "LEAD", lead.getId(),
                "Created lead " + lead.getLeadCode() + " for " + lead.getCustomerName() + ".");

        if (lead.getAssignedAgent() != null && lead.getAssignedAgent().getUser() != null) {
            notificationService.notifyUser(lead.getAssignedAgent().getUser(), "New lead assigned",
                    lead.getCustomerName() + " (" + lead.getLeadCode() + ") is now in your pipeline.",
                    "LEAD", "LEAD", lead.getId());
        }
        notificationService.notifyAdmins("New lead captured",
                lead.getCustomerName() + " enquired via " + lead.getLeadSource() + " for "
                        + (lead.getPreferredLocation() == null ? "a property" : lead.getPreferredLocation()) + ".",
                "LEAD", "LEAD", lead.getId());

        return mapOne(lead);
    }

    @Transactional
    public LeadDtos.Response update(Long id, LeadDtos.Request request) {
        Lead lead = findLead(id);
        assertCanEdit(lead);

        String previousStatus = lead.getStatus();
        Employee previousAgent = lead.getAssignedAgent();
        apply(lead, request);

        if (currentUserService.hasRole("SALES_AGENT")) {
            lead.setAssignedAgent(previousAgent);
        }

        if (!previousStatus.equals(lead.getStatus())) {
            lead.getHistory().add(new LeadHistory(lead, lead.getStatus(),
                    "Status updated from " + previousStatus + " to " + lead.getStatus() + ".",
                    currentUserService.getCurrentUser()));
        }
        if (!sameAgent(previousAgent, lead.getAssignedAgent()) && lead.getAssignedAgent() != null) {
            lead.getHistory().add(new LeadHistory(lead, lead.getStatus(),
                    "Lead assigned to " + lead.getAssignedAgent().getFullName() + ".",
                    currentUserService.getCurrentUser()));
            if (lead.getAssignedAgent().getUser() != null) {
                notificationService.notifyUser(lead.getAssignedAgent().getUser(), "Lead assigned",
                        lead.getCustomerName() + " (" + lead.getLeadCode() + ") has been assigned to you.",
                        "LEAD", "LEAD", lead.getId());
            }
        }

        leadRepository.save(lead);
        activityLogService.log("UPDATE", "LEAD", lead.getId(),
                "Updated lead " + lead.getLeadCode() + " (" + lead.getCustomerName() + ").");
        return mapOne(lead);
    }

    @Transactional
    public LeadDtos.Response updateStatus(Long id, LeadDtos.StatusRequest request) {
        Lead lead = findLead(id);
        assertCanEdit(lead);

        String previous = lead.getStatus();
        lead.setStatus(request.status());
        lead.getHistory().add(new LeadHistory(lead, lead.getStatus(),
                request.remarks() == null || request.remarks().isBlank()
                        ? "Status changed from " + previous + " to " + request.status() + "."
                        : request.remarks(),
                currentUserService.getCurrentUser()));

        if ("CONVERTED".equals(request.status())) {
            lead.setFollowUpDate(null);
        }

        leadRepository.save(lead);
        activityLogService.log("STATUS_CHANGE", "LEAD", lead.getId(),
                "Lead " + lead.getLeadCode() + " moved from " + previous + " to " + lead.getStatus() + ".");

        notificationService.notifyAdmins("Lead status updated",
                lead.getCustomerName() + " (" + lead.getLeadCode() + ") moved to "
                        + lead.getStatus().replace('_', ' ') + ".",
                "LEAD", "LEAD", lead.getId());

        return mapOne(lead);
    }

    @Transactional
    public LeadDtos.Response assign(Long id, LeadDtos.AssignRequest request) {
        Lead lead = findLead(id);
        Employee agent = employeeRepository.findById(request.agentId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee", request.agentId()));

        if (!"ACTIVE".equals(agent.getStatus())) {
            throw new BadRequestException("Inactive employees cannot be assigned new leads");
        }

        lead.setAssignedAgent(agent);
        lead.getHistory().add(new LeadHistory(lead, lead.getStatus(),
                "Lead assigned to " + agent.getFullName()
                        + (request.remarks() == null || request.remarks().isBlank() ? "." : ". " + request.remarks()),
                currentUserService.getCurrentUser()));
        leadRepository.save(lead);

        if (agent.getUser() != null) {
            notificationService.notifyUser(agent.getUser(), "New lead assigned",
                    lead.getCustomerName() + " (" + lead.getLeadCode() + ") has been assigned to you.",
                    "LEAD", "LEAD", lead.getId());
        }
        activityLogService.log("ASSIGN", "LEAD", lead.getId(),
                "Assigned lead " + lead.getLeadCode() + " to " + agent.getFullName() + ".");

        return mapOne(lead);
    }

    @Transactional
    public LeadDtos.Response addNote(Long id, String note) {
        Lead lead = findLead(id);
        assertCanEdit(lead);
        String existing = lead.getNotes() == null || lead.getNotes().isBlank() ? "" : lead.getNotes().trim() + "\n\n";
        lead.setNotes(existing + LocalDate.now() + ": " + note.trim());
        lead.getHistory().add(new LeadHistory(lead, lead.getStatus(), "Note: " + note.trim(),
                currentUserService.getCurrentUser()));
        leadRepository.save(lead);
        activityLogService.log("UPDATE", "LEAD", lead.getId(), "Added a note to lead " + lead.getLeadCode() + ".");
        return mapOne(lead);
    }

    @Transactional
    public CustomerDtos.Response convert(Long id, LeadDtos.ConvertRequest request) {
        Lead lead = findLead(id);
        assertCanEdit(lead);
        return customerService.convertFromLead(id, request);
    }

    @Transactional
    public void delete(Long id) {
        Lead lead = findLead(id);
        if (customerRepository.existsByLeadId(id)) {
            throw new BadRequestException("This lead has been converted to a customer and cannot be deleted.");
        }
        String code = lead.getLeadCode();
        leadRepository.delete(lead);
        activityLogService.log("DELETE", "LEAD", id, "Deleted lead " + code + ".");
    }

    private void apply(Lead lead, LeadDtos.Request request) {
        lead.setCustomerName(request.customerName().trim());
        lead.setEmail(request.email());
        lead.setPhone(request.phone());
        lead.setAlternativePhone(request.alternativePhone());
        lead.setPropertyType(request.propertyType());
        lead.setBudget(request.budget());
        lead.setPreferredLocation(request.preferredLocation());
        lead.setLeadSource(request.leadSource());
        lead.setStatus(request.status() == null ? "NEW" : request.status());
        lead.setPriority(request.priority() == null ? "MEDIUM" : request.priority());
        lead.setFollowUpDate(request.followUpDate());
        lead.setNotes(request.notes());

        if (request.interestedPropertyId() == null) {
            lead.setInterestedProperty(null);
        } else {
            Property property = propertyRepository.findById(request.interestedPropertyId())
                    .orElseThrow(() -> new ResourceNotFoundException("Property", request.interestedPropertyId()));
            lead.setInterestedProperty(property);
        }

        if (request.assignedAgentId() == null) {
            lead.setAssignedAgent(null);
        } else {
            Employee agent = employeeRepository.findById(request.assignedAgentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", request.assignedAgentId()));
            if (!"ACTIVE".equals(agent.getStatus())) {
                throw new BadRequestException("Inactive employees cannot be assigned leads");
            }
            lead.setAssignedAgent(agent);
        }
    }

    private LeadDtos.Response mapOne(Lead lead) {
        String createdByName = lead.getCreatedBy() == null ? null
                : userRepository.findById(lead.getCreatedBy()).map(User::getFullName).orElse(null);
        return ApiMappers.toLead(lead, customerRepository.existsByLeadId(lead.getId()), createdByName);
    }

    private Lead findLead(Long id) {
        return leadRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Lead", id));
    }

    private void assertCanView(Lead lead) {
        if (!currentUserService.hasRole("SALES_AGENT")) return;
        Long employeeId = currentUserService.getCurrentEmployeeId();
        if (lead.getAssignedAgent() == null || !lead.getAssignedAgent().getId().equals(employeeId)) {
            throw new AccessDeniedException("This lead is not assigned to you");
        }
    }

    private void assertCanEdit(Lead lead) {
        assertCanView(lead);
    }

    private Long resolveAgentScope(Long requestedAgentId) {
        if (currentUserService.hasRole("SALES_AGENT")) {
            Long ownId = currentUserService.getCurrentEmployeeId();
            if (ownId == null) {
                throw new BadRequestException("Your account is not linked to an employee profile");
            }
            return ownId;
        }
        return requestedAgentId;
    }

    private boolean sameAgent(Employee a, Employee b) {
        if (a == null && b == null) return true;
        if (a == null || b == null) return false;
        return a.getId().equals(b.getId());
    }

    private Map<Long, String> resolveUserNames(List<Lead> leads) {
        List<Long> ids = leads.stream().map(Lead::getCreatedBy).filter(java.util.Objects::nonNull).distinct().toList();
        return userRepository.findAllById(ids).stream().collect(Collectors.toMap(User::getId, User::getFullName));
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Pageable pageRequest(int page, int size, String sortBy, String direction) {
        String field = sortBy == null || !SORTABLE.contains(sortBy) ? "createdAt" : sortBy;
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(dir, field));
    }
}
