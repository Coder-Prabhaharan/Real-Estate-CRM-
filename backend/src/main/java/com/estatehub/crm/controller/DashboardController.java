package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.dto.DashboardDtos;
import com.estatehub.crm.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ApiResponse<DashboardDtos.Response> summary() {
        return ApiResponse.ok(dashboardService.summary());
    }
}
