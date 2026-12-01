package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.DealDtos;
import com.estatehub.crm.entity.Customer;
import com.estatehub.crm.entity.Deal;
import com.estatehub.crm.entity.DealTransaction;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.DealRepository;
import com.estatehub.crm.repository.DealTransactionRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.security.CurrentUserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

@Service
public class DealService {

    private static final Set<String> SORTABLE = Set.of(
            "createdAt", "dealValue", "status", "expectedCloseDate", "closedDate", "title");
    private static final List<String> ACTIVE_STATUSES = List.of("NEW", "NEGOTIATION", "AGREEMENT");
    private static final List<String> FINAL_STATUSES = List.of("CLOSED_WON", "CLOSED_LOST");

    private final DealRepository dealRepository;
    private final DealTransactionRepository transactionRepository;
    private final CustomerRepository customerRepository;
    private final PropertyRepository propertyRepository;
    private final EmployeeRepository employeeRepository;
    private final CurrentUserService currentUserService;
    private final CodeGenerator codeGenerator;
    private final NotificationService notificationService;
    private final ActivityLogService activityLogService;

    public DealService(DealRepository dealRepository, DealTransactionRepository transactionRepository,
                       CustomerRepository customerRepository, PropertyRepository propertyRepository,
                       EmployeeRepository employeeRepository, CurrentUserService currentUserService,
                       CodeGenerator codeGenerator, NotificationService notificationService,
                       ActivityLogService activityLogService) {
        this.dealRepository = dealRepository;
        this.transactionRepository = transactionRepository;
        this.customerRepository = customerRepository;
        this.propertyRepository = propertyRepository;
        this.employeeRepository = employeeRepository;
        this.currentUserService = currentUserService;
        this.codeGenerator = codeGenerator;
        this.notificationService = notificationService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<DealDtos.Response> list(String q, String status, Long agentId,
                                                LocalDate from, LocalDate to, int page, int size,
                                                String sortBy, String direction) {
        Long scopedAgent = resolveAgentScope(agentId);
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        Page<Deal> result = dealRepository.search(blankToNull(q), blankToNull(status), scopedAgent,
                from == null ? null : from.atStartOfDay(),
                to == null ? null : to.atTime(23, 59, 59),
                pageable);
        Page<DealDtos.Response> mapped = result.map(deal -> {
            DealDtos.Response base = ApiMappers.toDeal(deal, false);
            return new DealDtos.Response(base.id(), base.dealCode(), base.title(), base.customerId(),
                    base.customerName(), base.propertyId(), base.propertyTitle(), base.agentId(), base.agentName(),
                    base.dealValue(), base.advancePayment(), base.remainingAmount(), base.collectedAmount(),
                    base.status(), base.expectedCloseDate(), base.closedDate(), base.notes(),
                    List.of(), base.createdByName(), base.createdAt(), base.updatedAt());
        });
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public DealDtos.Response get(Long id) {
        Deal deal = findDeal(id);
        assertCanView(deal);
        return ApiMappers.toDeal(deal, true);
    }

    @Transactional
    public DealDtos.Response create(DealDtos.Request request) {
        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer", request.customerId()));
        Property property = propertyRepository.findById(request.propertyId())
                .orElseThrow(() -> new ResourceNotFoundException("Property", request.propertyId()));

        if (dealRepository.existsByPropertyIdAndStatusIn(property.getId(), ACTIVE_STATUSES)) {
            throw new BadRequestException("This property already has an active deal in progress");
        }
        if (List.of("SOLD", "RENTED", "INACTIVE").contains(property.getStatus())) {
            throw new BadRequestException("Deals cannot be created for a property marked " + property.getStatus());
        }

        Deal deal = new Deal();
        deal.setDealCode(codeGenerator.nextDealCode());
        deal.setCreatedBy(currentUserService.getCurrentUserId());
        deal.setCustomer(customer);
        deal.setProperty(property);
        deal.setTitle(request.title().trim());
        deal.setDealValue(request.dealValue());
        deal.setStatus(request.status() == null ? "NEW" : request.status());
        deal.setExpectedCloseDate(request.expectedCloseDate());
        deal.setNotes(request.notes());

        if (currentUserService.hasRole("SALES_AGENT")) {
            deal.setAgent(employeeRepository.findById(requireOwnEmployeeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee profile not linked")));
        } else if (request.agentId() != null) {
            deal.setAgent(employeeRepository.findById(request.agentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", request.agentId())));
        } else {
            deal.setAgent(customer.getAssignedAgent());
        }

        BigDecimal advance = request.advancePayment() == null ? BigDecimal.ZERO : request.advancePayment();
        deal.setAdvancePayment(advance);
        deal.setRemainingAmount(request.dealValue().subtract(advance).max(BigDecimal.ZERO));
        if (FINAL_STATUSES.contains(deal.getStatus())) {
            deal.setClosedDate(LocalDate.now());
        }

        deal = dealRepository.save(deal);

        if (advance.compareTo(BigDecimal.ZERO) > 0) {
            DealTransaction transaction = new DealTransaction();
            transaction.setDeal(deal);
            transaction.setAmount(advance);
            transaction.setTransactionType("ADVANCE");
            transaction.setPaymentMode("BANK_TRANSFER");
            transaction.setTransactionDate(LocalDate.now());
            transaction.setNotes("Advance recorded at deal creation");
            transaction.setCreatedBy(currentUserService.getCurrentUserId());
            deal.getTransactions().add(transaction);
            deal = dealRepository.save(deal);
        }

        if ("CLOSED_WON".equals(deal.getStatus())) {
            markPropertyDeal(deal);
        }

        activityLogService.log("CREATE", "DEAL", deal.getId(),
                "Created deal " + deal.getDealCode() + " worth ₹" + deal.getDealValue() + ".");
        notificationService.notifyAdmins("New deal created",
                deal.getDealCode() + " — " + deal.getTitle() + " (" + deal.getCustomer().getFullName() + ").",
                "DEAL", "DEAL", deal.getId());

        return ApiMappers.toDeal(dealRepository.findById(deal.getId()).orElse(deal), true);
    }

    @Transactional
    public DealDtos.Response update(Long id, DealDtos.Request request) {
        Deal deal = findDeal(id);
        assertCanView(deal);
        if (FINAL_STATUSES.contains(deal.getStatus())) {
            throw new BadRequestException("Closed deals cannot be edited. Reopen the deal first through status update.");
        }

        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer", request.customerId()));
        Property property = propertyRepository.findById(request.propertyId())
                .orElseThrow(() -> new ResourceNotFoundException("Property", request.propertyId()));

        deal.setTitle(request.title().trim());
        deal.setCustomer(customer);
        deal.setProperty(property);
        deal.setDealValue(request.dealValue());
        deal.setStatus(request.status() == null ? deal.getStatus() : request.status());
        deal.setExpectedCloseDate(request.expectedCloseDate());
        deal.setNotes(request.notes());

        if (!currentUserService.hasRole("SALES_AGENT")) {
            deal.setAgent(request.agentId() == null ? deal.getAgent()
                    : employeeRepository.findById(request.agentId())
                        .orElseThrow(() -> new ResourceNotFoundException("Employee", request.agentId())));
        }

        BigDecimal advance = request.advancePayment() == null ? deal.getAdvancePayment() : request.advancePayment();
        deal.setAdvancePayment(advance);
        deal.setRemainingAmount(deal.getDealValue().subtract(advance).max(BigDecimal.ZERO));

        if (FINAL_STATUSES.contains(deal.getStatus()) && deal.getClosedDate() == null) {
            deal.setClosedDate(LocalDate.now());
        }
        dealRepository.save(deal);

        if ("CLOSED_WON".equals(deal.getStatus())) {
            markPropertyDeal(deal);
        }

        activityLogService.log("UPDATE", "DEAL", deal.getId(), "Updated deal " + deal.getDealCode() + ".");
        return ApiMappers.toDeal(deal, true);
    }

    @Transactional
    public DealDtos.Response updateStatus(Long id, DealDtos.StatusRequest request) {
        Deal deal = findDeal(id);
        assertCanView(deal);

        String previous = deal.getStatus();
        deal.setStatus(request.status());
        if (FINAL_STATUSES.contains(request.status())) {
            deal.setClosedDate(LocalDate.now());
            deal.setRemainingAmount("CLOSED_WON".equals(request.status())
                    ? deal.getRemainingAmount() : deal.getRemainingAmount());
        } else {
            deal.setClosedDate(null);
        }
        dealRepository.save(deal);

        if ("CLOSED_WON".equals(request.status())) {
            markPropertyDeal(deal);
        }

        activityLogService.log("STATUS_CHANGE", "DEAL", deal.getId(),
                "Deal " + deal.getDealCode() + " moved from " + previous + " to " + request.status() + ".");
        notificationService.notifyAdmins("Deal status updated",
                deal.getDealCode() + " moved from " + previous.replace('_', ' ') + " to "
                        + request.status().replace('_', ' ') + ".",
                "DEAL", "DEAL", deal.getId());
        if (deal.getAgent() != null && deal.getAgent().getUser() != null) {
            notificationService.notifyUser(deal.getAgent().getUser(), "Deal status updated",
                    deal.getDealCode() + " is now " + request.status().replace('_', ' ') + ".",
                    "DEAL", "DEAL", deal.getId());
        }

        return ApiMappers.toDeal(deal, true);
    }

    @Transactional
    public DealDtos.Response addTransaction(Long id, DealDtos.TransactionRequest request) {
        Deal deal = findDeal(id);
        assertCanView(deal);

        DealTransaction transaction = new DealTransaction();
        transaction.setDeal(deal);
        transaction.setAmount(request.amount());
        transaction.setTransactionType(request.transactionType());
        transaction.setPaymentMode(request.paymentMode() == null ? "BANK_TRANSFER" : request.paymentMode());
        transaction.setTransactionDate(request.transactionDate());
        transaction.setReferenceNo(request.referenceNo());
        transaction.setNotes(request.notes());
        transaction.setCreatedBy(currentUserService.getCurrentUserId());
        transactionRepository.save(transaction);

        BigDecimal collected = transactionRepository.sumCollectedByDeal(deal.getId());
        deal.setAdvancePayment(collected);
        deal.setRemainingAmount(deal.getDealValue().subtract(collected).max(BigDecimal.ZERO));
        dealRepository.save(deal);

        activityLogService.log("CREATE", "DEAL_TRANSACTION", deal.getId(),
                "Recorded " + request.transactionType() + " payment of ₹" + request.amount()
                        + " for deal " + deal.getDealCode() + ".");
        return ApiMappers.toDeal(deal, true);
    }

    @Transactional
    public void delete(Long id) {
        Deal deal = findDeal(id);
        Property property = deal.getProperty();
        if ("CLOSED_WON".equals(deal.getStatus()) && List.of("SOLD", "RENTED").contains(property.getStatus())) {
            property.setStatus("AVAILABLE");
            propertyRepository.save(property);
        }
        String code = deal.getDealCode();
        dealRepository.delete(deal);
        activityLogService.log("DELETE", "DEAL", id, "Deleted deal " + code + ".");
    }

    private void markPropertyDeal(Deal deal) {
        Property property = deal.getProperty();
        property.setStatus("RENT".equals(property.getListingType()) ? "RENTED" : "SOLD");
        propertyRepository.save(property);

        Customer customer = deal.getCustomer();
        customer.setStatus("CONVERTED");
        customerRepository.save(customer);
    }

    private Deal findDeal(Long id) {
        return dealRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Deal", id));
    }

    private void assertCanView(Deal deal) {
        if (!currentUserService.hasRole("SALES_AGENT")) return;
        Long ownId = requireOwnEmployeeId();
        if (deal.getAgent() == null || !deal.getAgent().getId().equals(ownId)) {
            throw new AccessDeniedException("This deal is not assigned to you");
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
        String field = sortBy == null || !SORTABLE.contains(sortBy) ? "createdAt" : sortBy;
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(dir, field));
    }
}
