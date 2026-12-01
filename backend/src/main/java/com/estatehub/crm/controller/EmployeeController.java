package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.EmployeeDtos;
import com.estatehub.crm.dto.ReportDtos;
import com.estatehub.crm.service.EmployeeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<PageResponse<EmployeeDtos.Response>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String department,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        return ApiResponse.ok(employeeService.list(q, status, department, page, size, sortBy, direction));
    }

    @GetMapping("/agents")
    public ApiResponse<List<EmployeeDtos.Response>> agents() {
        return ApiResponse.ok(employeeService.agents());
    }

    @GetMapping("/performance")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<List<EmployeeDtos.PerformanceResponse>> performance() {
        return ApiResponse.ok(employeeService.performance().stream()
                .map(this::toPerformance)
                .toList());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<EmployeeDtos.Response> get(@PathVariable Long id) {
        return ApiResponse.ok(employeeService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<EmployeeDtos.Response>> create(
            @Valid @RequestBody EmployeeDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Employee created successfully", employeeService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<EmployeeDtos.Response> update(@PathVariable Long id,
                                                     @Valid @RequestBody EmployeeDtos.Request request) {
        return ApiResponse.ok("Employee updated successfully", employeeService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<EmployeeDtos.Response> updateStatus(@PathVariable Long id,
                                                           @Valid @RequestBody EmployeeDtos.StatusRequest request) {
        return ApiResponse.ok("Employee status updated", employeeService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        employeeService.delete(id);
        return ApiResponse.ok("Employee deleted successfully", null);
    }

    private EmployeeDtos.PerformanceResponse toPerformance(ReportDtos.AgentPerformance item) {
        return new EmployeeDtos.PerformanceResponse(
                item.employeeId(), item.employeeCode(), item.employeeName(), item.designation(),
                item.department(), item.totalLeads(), item.convertedLeads(), item.siteVisits(),
                item.dealsWon(), item.revenue(), item.conversionRate());
    }
}
