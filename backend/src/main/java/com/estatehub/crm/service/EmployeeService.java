package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.EmployeeDtos;
import com.estatehub.crm.dto.ReportDtos;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.Role;
import com.estatehub.crm.entity.User;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.DealRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.LeadRepository;
import com.estatehub.crm.repository.RoleRepository;
import com.estatehub.crm.repository.UserRepository;
import com.estatehub.crm.security.CurrentUserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

@Service
public class EmployeeService {

    private static final Set<String> SORTABLE = Set.of(
            "createdAt", "fullName", "designation", "department", "dateOfJoining", "salary", "employeeCode");

    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final LeadRepository leadRepository;
    private final DealRepository dealRepository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUserService;
    private final CodeGenerator codeGenerator;
    private final ActivityLogService activityLogService;

    public EmployeeService(EmployeeRepository employeeRepository, UserRepository userRepository,
                           RoleRepository roleRepository, LeadRepository leadRepository,
                           DealRepository dealRepository, PasswordEncoder passwordEncoder,
                           CurrentUserService currentUserService, CodeGenerator codeGenerator,
                           ActivityLogService activityLogService) {
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.leadRepository = leadRepository;
        this.dealRepository = dealRepository;
        this.passwordEncoder = passwordEncoder;
        this.currentUserService = currentUserService;
        this.codeGenerator = codeGenerator;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<EmployeeDtos.Response> list(String q, String status, String department,
                                                    int page, int size, String sortBy, String direction) {
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        Page<Employee> result = employeeRepository.search(blankToNull(q), blankToNull(status),
                blankToNull(department), pageable);
        Page<EmployeeDtos.Response> mapped = result.map(this::mapOne);
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public EmployeeDtos.Response get(Long id) {
        return mapOne(findEmployee(id));
    }

    @Transactional(readOnly = true)
    public List<EmployeeDtos.Response> agents() {
        return employeeRepository.findAllByStatusOrderByFullNameAsc("ACTIVE").stream()
                .map(this::mapLight)
                .toList();
    }

    @Transactional
    public EmployeeDtos.Response create(EmployeeDtos.Request request) {
        String email = request.email().trim().toLowerCase();
        if (employeeRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("An employee with this email already exists");
        }

        User user = null;
        if (request.role() != null && !request.role().isBlank()) {
            if (userRepository.existsByEmailIgnoreCase(email)) {
                throw new BadRequestException("A user account with this email already exists");
            }
            user = createUser(request, email);
        }

        Employee employee = new Employee();
        employee.setEmployeeCode(codeGenerator.nextEmployeeCode());
        employee.setUser(user);
        apply(employee, request);
        employee = employeeRepository.save(employee);

        activityLogService.log("CREATE", "EMPLOYEE", employee.getId(),
                "Created employee " + employee.getEmployeeCode() + " — " + employee.getFullName() + ".");
        return mapOne(employee);
    }

    @Transactional
    public EmployeeDtos.Response update(Long id, EmployeeDtos.Request request) {
        Employee employee = findEmployee(id);
        String email = request.email().trim().toLowerCase();

        if (!employee.getEmail().equalsIgnoreCase(email) && employeeRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("An employee with this email already exists");
        }

        apply(employee, request);

        User user = employee.getUser();
        if (request.role() != null && !request.role().isBlank()) {
            Role role = roleRepository.findByName(request.role().toUpperCase())
                    .orElseThrow(() -> new BadRequestException("Invalid role"));
            if (user == null) {
                if (userRepository.existsByEmailIgnoreCase(email)) {
                    throw new BadRequestException("A user account with this email already exists");
                }
                user = createUser(request, email);
                employee.setUser(user);
            } else {
                user.setEmail(email);
                user.setFullName(request.fullName().trim());
                user.setPhone(request.phone());
                user.setRole(role);
                if (request.status() != null) {
                    user.setStatus(request.status());
                }
                if (request.password() != null && !request.password().isBlank()) {
                    user.setPassword(passwordEncoder.encode(request.password()));
                }
                userRepository.save(user);
            }
        } else if (user != null) {
            user.setFullName(request.fullName().trim());
            user.setPhone(request.phone());
            user.setEmail(email);
            if (request.status() != null) user.setStatus(request.status());
            if (request.password() != null && !request.password().isBlank()) {
                user.setPassword(passwordEncoder.encode(request.password()));
            }
            userRepository.save(user);
        }

        employeeRepository.save(employee);
        activityLogService.log("UPDATE", "EMPLOYEE", employee.getId(),
                "Updated employee " + employee.getEmployeeCode() + " (" + employee.getFullName() + ").");
        return mapOne(employee);
    }

    @Transactional
    public EmployeeDtos.Response updateStatus(Long id, String status) {
        Employee employee = findEmployee(id);
        employee.setStatus(status.toUpperCase());
        if (employee.getUser() != null) {
            employee.getUser().setStatus(status.toUpperCase());
            userRepository.save(employee.getUser());
        }
        employeeRepository.save(employee);
        activityLogService.log("STATUS_CHANGE", "EMPLOYEE", employee.getId(),
                "Employee " + employee.getEmployeeCode() + " status set to " + status + ".");
        return mapOne(employee);
    }

    @Transactional
    public void delete(Long id) {
        Employee employee = findEmployee(id);
        if (employee.getUser() != null && employee.getUser().getId().equals(currentUserService.getCurrentUserId())) {
            throw new BadRequestException("You cannot delete your own employee profile");
        }
        String code = employee.getEmployeeCode();
        if (employee.getUser() != null) {
            User user = employee.getUser();
            user.setStatus("INACTIVE");
            userRepository.save(user);
        }
        employee.setUser(null);
        employeeRepository.save(employee);
        employeeRepository.delete(employee);
        activityLogService.log("DELETE", "EMPLOYEE", id, "Deleted employee " + code + " and deactivated their login.");
    }

    @Transactional(readOnly = true)
    public List<ReportDtos.AgentPerformance> performance() {
        List<ReportDtos.AgentPerformance> performance = new ArrayList<>();
        for (Object[] row : dealRepository.agentPerformance()) {
            ReportDtos.AgentPerformance base = ApiMappers.toAgentPerformance(row);
            Employee employee = employeeRepository.findById(base.employeeId()).orElse(null);
            if (employee == null) continue;
            performance.add(new ReportDtos.AgentPerformance(
                    base.employeeId(),
                    employee.getEmployeeCode(),
                    employee.getFullName(),
                    employee.getDesignation(),
                    employee.getDepartment(),
                    base.totalLeads(),
                    base.convertedLeads(),
                    base.siteVisits(),
                    base.dealsWon(),
                    base.revenue(),
                    base.conversionRate()
            ));
        }
        return performance;
    }

    private User createUser(EmployeeDtos.Request request, String email) {
        Role role = roleRepository.findByName(request.role().toUpperCase())
                .orElseThrow(() -> new BadRequestException("Invalid role: " + request.role()));
        String password = request.password() == null || request.password().isBlank()
                ? "EstateHub@123" : request.password();

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(request.phone());
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(role);
        user.setStatus(request.status() == null ? "ACTIVE" : request.status());
        return userRepository.save(user);
    }

    private void apply(Employee employee, EmployeeDtos.Request request) {
        employee.setFullName(request.fullName().trim());
        employee.setEmail(request.email().trim().toLowerCase());
        employee.setPhone(request.phone());
        employee.setDesignation(request.designation().trim());
        employee.setDepartment(request.department().trim());
        employee.setDateOfBirth(request.dateOfBirth());
        employee.setDateOfJoining(request.dateOfJoining() == null ? LocalDate.now() : request.dateOfJoining());
        employee.setAddress(request.address());
        employee.setSalary(request.salary());
        employee.setStatus(request.status() == null ? "ACTIVE" : request.status());
    }

    private EmployeeDtos.Response mapOne(Employee employee) {
        long assignedLeads = leadRepository.countByAssignedAgentId(employee.getId());
        long convertedLeads = leadRepository.countByAssignedAgentIdAndStatus(employee.getId(), "CONVERTED");
        long activeDeals = dealRepository.countByAgentIdAndStatus(employee.getId(), "NEW")
                + dealRepository.countByAgentIdAndStatus(employee.getId(), "NEGOTIATION")
                + dealRepository.countByAgentIdAndStatus(employee.getId(), "AGREEMENT");
        long closedDeals = dealRepository.countByAgentIdAndStatus(employee.getId(), "CLOSED_WON");
        BigDecimal revenue = dealRepository.sumClosedWonValueForAgent(employee.getId());
        return ApiMappers.toEmployee(employee, assignedLeads, convertedLeads, activeDeals, closedDeals,
                revenue == null ? BigDecimal.ZERO : revenue);
    }

    private EmployeeDtos.Response mapLight(Employee employee) {
        return ApiMappers.toEmployee(employee, 0, 0, 0, 0, BigDecimal.ZERO);
    }

    private Employee findEmployee(Long id) {
        return employeeRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Employee", id));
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
