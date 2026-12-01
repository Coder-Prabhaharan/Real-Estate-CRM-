package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.dto.ReportDtos;
import com.estatehub.crm.service.ReportService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping
    public ApiResponse<List<Map<String, String>>> catalogue() {
        return ApiResponse.ok(List.of(
                report("properties", "Property Inventory", "Stock, pricing and status mix of the property portfolio."),
                report("leads", "Lead Conversion", "Lead sources, funnel status and conversion performance."),
                report("sales", "Sales & Revenue", "Closed deals, collections and live pipeline value."),
                report("agents", "Agent Performance", "Leads, visits, deals won and revenue by agent."),
                report("customers", "Customer Report", "Customer mix by type, status and city."),
                report("site-visits", "Site Visits", "Visit outcomes, ratings and agent activity."),
                report("follow-ups", "Follow-ups", "Follow-up workload, outcomes and overdue items."),
                report("tasks", "Tasks", "Task completion, priorities and overdue items.")
        ));
    }

    @GetMapping("/properties")
    public ApiResponse<ReportDtos.Response> properties(@RequestParam(required = false) LocalDate from,
                                                       @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.properties(from, to));
    }

    @GetMapping("/leads")
    public ApiResponse<ReportDtos.Response> leads(@RequestParam(required = false) LocalDate from,
                                                  @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.leads(from, to));
    }

    @GetMapping("/sales")
    public ApiResponse<ReportDtos.Response> sales(@RequestParam(required = false) LocalDate from,
                                                  @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.sales(from, to));
    }

    @GetMapping("/agents")
    public ApiResponse<ReportDtos.Response> agents(@RequestParam(required = false) LocalDate from,
                                                   @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.agents(from, to));
    }

    @GetMapping("/customers")
    public ApiResponse<ReportDtos.Response> customers(@RequestParam(required = false) LocalDate from,
                                                      @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.customers(from, to));
    }

    @GetMapping("/site-visits")
    public ApiResponse<ReportDtos.Response> siteVisits(@RequestParam(required = false) LocalDate from,
                                                       @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.siteVisits(from, to));
    }

    @GetMapping("/follow-ups")
    public ApiResponse<ReportDtos.Response> followUps(@RequestParam(required = false) LocalDate from,
                                                      @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.followUps(from, to));
    }

    @GetMapping("/tasks")
    public ApiResponse<ReportDtos.Response> tasks(@RequestParam(required = false) LocalDate from,
                                                  @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(reportService.tasks(from, to));
    }

    private Map<String, String> report(String id, String title, String description) {
        return Map.of("id", id, "title", title, "description", description);
    }
}
