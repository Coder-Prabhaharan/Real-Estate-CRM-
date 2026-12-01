package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.CustomerDtos;
import com.estatehub.crm.dto.DealDtos;
import com.estatehub.crm.dto.FollowUpDtos;
import com.estatehub.crm.dto.LeadDtos;
import com.estatehub.crm.dto.SiteVisitDtos;
import com.estatehub.crm.entity.Customer;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.Lead;
import com.estatehub.crm.entity.LeadHistory;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.DealRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.FollowUpRepository;
import com.estatehub.crm.repository.LeadRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.repository.SiteVisitRepository;
import com.estatehub.crm.security.CurrentUserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

@Service
public class CustomerService {

    private static final Set<String> SORTABLE = Set.of(
            "createdAt", "updatedAt", "fullName", "budget", "status", "customerType", "city");

    private final CustomerRepository customerRepository;
    private final LeadRepository leadRepository;
    private final PropertyRepository propertyRepository;
    private final EmployeeRepository employeeRepository;
    private final FollowUpRepository followUpRepository;
    private final SiteVisitRepository siteVisitRepository;
    private final DealRepository dealRepository;
    private final CurrentUserService currentUserService;
    private final CodeGenerator codeGenerator;
    private final NotificationService notificationService;
    private final ActivityLogService activityLogService;

    public CustomerService(CustomerRepository customerRepository, LeadRepository leadRepository,
                           PropertyRepository propertyRepository, EmployeeRepository employeeRepository,
                           FollowUpRepository followUpRepository, SiteVisitRepository siteVisitRepository,
                           DealRepository dealRepository, CurrentUserService currentUserService,
                           CodeGenerator codeGenerator, NotificationService notificationService,
                           ActivityLogService activityLogService) {
        this.customerRepository = customerRepository;
        this.leadRepository = leadRepository;
        this.propertyRepository = propertyRepository;
        this.employeeRepository = employeeRepository;
        this.followUpRepository = followUpRepository;
        this.siteVisitRepository = siteVisitRepository;
        this.dealRepository = dealRepository;
        this.currentUserService = currentUserService;
        this.codeGenerator = codeGenerator;
        this.notificationService = notificationService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerDtos.Response> list(String q, String type, String status, String city,
                                                    Long agentId, int page, int size, String sortBy, String direction) {
        Long scopedAgent = resolveAgentScope(agentId);
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        Page<Customer> result = customerRepository.search(blankToNull(q), blankToNull(type), blankToNull(status),
                blankToNull(city), scopedAgent, pageable);

        Page<CustomerDtos.Response> mapped = result.map(customer -> ApiMappers.toCustomer(customer,
                dealRepository.countByCustomerId(customer.getId()),
                siteVisitRepository.countByCustomerId(customer.getId())));
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public CustomerDtos.DetailResponse get(Long id) {
        Customer customer = findCustomer(id);
        assertCanView(customer);

        List<FollowUpDtos.Response> followUps = followUpRepository.findByCustomerIdOrderByFollowUpDateDesc(id)
                .stream().map(ApiMappers::toFollowUp).toList();
        List<SiteVisitDtos.Response> visits = siteVisitRepository.findByCustomerIdOrderByVisitDateDesc(id)
                .stream().map(ApiMappers::toSiteVisit).toList();
        List<DealDtos.Response> deals = dealRepository.findByCustomerIdOrderByCreatedAtDesc(id)
                .stream().map(deal -> ApiMappers.toDeal(deal, true)).toList();
        List<LeadDtos.HistoryResponse> leadHistory = customer.getLead() == null
                ? List.of()
                : customer.getLead().getHistory().stream()
                    .map(item -> new LeadDtos.HistoryResponse(item.getId(), item.getStatus(), item.getRemarks(),
                            item.getChangedBy() == null ? null : item.getChangedBy().getFullName(), item.getCreatedAt()))
                    .toList();

        return new CustomerDtos.DetailResponse(
                ApiMappers.toCustomer(customer, deals.size(), visits.size()),
                followUps, visits, deals, leadHistory);
    }

    @Transactional
    public CustomerDtos.Response create(CustomerDtos.Request request) {
        Customer customer = new Customer();
        customer.setCustomerCode(codeGenerator.nextCustomerCode());
        customer.setCreatedBy(currentUserService.getCurrentUserId());
        apply(customer, request);

        if (currentUserService.hasRole("SALES_AGENT")) {
            Long ownId = currentUserService.getCurrentEmployeeId();
            if (ownId != null) {
                customer.setAssignedAgent(employeeRepository.findById(ownId).orElse(null));
            }
        }

        customer = customerRepository.save(customer);
        activityLogService.log("CREATE", "CUSTOMER", customer.getId(),
                "Created customer " + customer.getCustomerCode() + " — " + customer.getFullName() + ".");
        return mapOne(customer);
    }

    @Transactional
    public CustomerDtos.Response update(Long id, CustomerDtos.Request request) {
        Customer customer = findCustomer(id);
        assertCanEdit(customer);
        Employee previousAgent = customer.getAssignedAgent();
        apply(customer, request);
        if (currentUserService.hasRole("SALES_AGENT")) {
            customer.setAssignedAgent(previousAgent);
        }
        customerRepository.save(customer);
        activityLogService.log("UPDATE", "CUSTOMER", customer.getId(),
                "Updated customer " + customer.getCustomerCode() + " (" + customer.getFullName() + ").");
        return mapOne(customer);
    }

    @Transactional
    public CustomerDtos.Response updateStatus(Long id, String status) {
        Customer customer = findCustomer(id);
        assertCanEdit(customer);
        customer.setStatus(status.toUpperCase());
        customerRepository.save(customer);
        activityLogService.log("STATUS_CHANGE", "CUSTOMER", customer.getId(),
                "Customer " + customer.getCustomerCode() + " status set to " + status + ".");
        return mapOne(customer);
    }

    @Transactional
    public void delete(Long id) {
        Customer customer = findCustomer(id);
        if (dealRepository.countByCustomerId(id) > 0) {
            throw new BadRequestException("This customer has linked deals and cannot be deleted. Mark them INACTIVE instead.");
        }
        String code = customer.getCustomerCode();
        customerRepository.delete(customer);
        activityLogService.log("DELETE", "CUSTOMER", id, "Deleted customer " + code + ".");
    }

    /**
     * Converts a qualified lead into a customer and records the conversion in the lead timeline.
     */
    @Transactional
    public CustomerDtos.Response convertFromLead(Long leadId, LeadDtos.ConvertRequest request) {
        Lead lead = leadRepository.findById(leadId).orElseThrow(() -> new ResourceNotFoundException("Lead", leadId));

        if (customerRepository.existsByLeadId(leadId)) {
            throw new BadRequestException("This lead has already been converted to a customer");
        }

        Customer customer = new Customer();
        customer.setCustomerCode(codeGenerator.nextCustomerCode());
        customer.setFullName(lead.getCustomerName());
        customer.setEmail(lead.getEmail());
        customer.setPhone(lead.getPhone());
        customer.setAddress(request == null ? null : request.address());
        customer.setCity(request != null && request.city() != null && !request.city().isBlank()
                ? request.city()
                : (lead.getPreferredLocation() == null ? null
                    : lead.getPreferredLocation().split(",")[0].trim()));
        customer.setCustomerType(request == null || request.customerType() == null ? "BUYER" : request.customerType());
        customer.setInterestedProperty(lead.getInterestedProperty());
        customer.setBudget(lead.getBudget());
        customer.setAssignedAgent(lead.getAssignedAgent());
        customer.setStatus("ACTIVE");
        customer.setNotes(request != null && request.notes() != null && !request.notes().isBlank()
                ? request.notes() : lead.getNotes());
        customer.setLead(lead);
        customer.setCreatedBy(currentUserService.getCurrentUserId());
        customer = customerRepository.save(customer);

        lead.setStatus("CONVERTED");
        lead.setFollowUpDate(null);
        lead.getHistory().add(new LeadHistory(lead, "CONVERTED",
                "Converted to customer " + customer.getCustomerCode() + ".",
                currentUserService.getCurrentUser()));
        leadRepository.save(lead);

        activityLogService.log("CONVERT", "LEAD", leadId,
                "Converted lead " + lead.getLeadCode() + " into customer " + customer.getCustomerCode() + ".");
        notificationService.notifyAdmins("Lead converted",
                lead.getCustomerName() + " (" + lead.getLeadCode() + ") was converted into a customer.",
                "LEAD", "LEAD", leadId);

        return mapOne(customer);
    }

    private CustomerDtos.Response mapOne(Customer customer) {
        return ApiMappers.toCustomer(customer,
                dealRepository.countByCustomerId(customer.getId()),
                siteVisitRepository.countByCustomerId(customer.getId()));
    }

    private void apply(Customer customer, CustomerDtos.Request request) {
        customer.setFullName(request.fullName().trim());
        customer.setEmail(request.email());
        customer.setPhone(request.phone());
        customer.setAddress(request.address());
        customer.setCity(request.city());
        customer.setCustomerType(request.customerType());
        customer.setBudget(request.budget());
        customer.setStatus(request.status() == null ? "ACTIVE" : request.status());
        customer.setNotes(request.notes());

        if (request.interestedPropertyId() == null) {
            customer.setInterestedProperty(null);
        } else {
            Property property = propertyRepository.findById(request.interestedPropertyId())
                    .orElseThrow(() -> new ResourceNotFoundException("Property", request.interestedPropertyId()));
            customer.setInterestedProperty(property);
        }

        if (request.assignedAgentId() == null) {
            customer.setAssignedAgent(null);
        } else {
            Employee agent = employeeRepository.findById(request.assignedAgentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", request.assignedAgentId()));
            customer.setAssignedAgent(agent);
        }

        if (request.leadId() != null) {
            customer.setLead(leadRepository.findById(request.leadId())
                    .orElseThrow(() -> new ResourceNotFoundException("Lead", request.leadId())));
        }
    }

    private Customer findCustomer(Long id) {
        return customerRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Customer", id));
    }

    private void assertCanView(Customer customer) {
        if (!currentUserService.hasRole("SALES_AGENT")) return;
        Long ownId = currentUserService.getCurrentEmployeeId();
        if (customer.getAssignedAgent() == null || !customer.getAssignedAgent().getId().equals(ownId)) {
            throw new AccessDeniedException("This customer is not assigned to you");
        }
    }

    private void assertCanEdit(Customer customer) {
        assertCanView(customer);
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

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Pageable pageRequest(int page, int size, String sortBy, String direction) {
        String field = sortBy == null || !SORTABLE.contains(sortBy) ? "createdAt" : sortBy;
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(dir, field));
    }
}
