package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.SiteVisitDtos;
import com.estatehub.crm.service.SiteVisitService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

import java.time.LocalDate;

@RestController
@RequestMapping("/api/site-visits")
public class SiteVisitController {

    private final SiteVisitService siteVisitService;

    public SiteVisitController(SiteVisitService siteVisitService) {
        this.siteVisitService = siteVisitService;
    }

    @GetMapping
    public ApiResponse<PageResponse<SiteVisitDtos.Response>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long agentId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "visitDate") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        return ApiResponse.ok(siteVisitService.list(q, status, agentId, from, to, page, size, sortBy, direction));
    }

    @GetMapping("/{id}")
    public ApiResponse<SiteVisitDtos.Response> get(@PathVariable Long id) {
        return ApiResponse.ok(siteVisitService.get(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SiteVisitDtos.Response>> create(
            @Valid @RequestBody SiteVisitDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Site visit scheduled", siteVisitService.create(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<SiteVisitDtos.Response> update(@PathVariable Long id,
                                                      @Valid @RequestBody SiteVisitDtos.Request request) {
        return ApiResponse.ok("Site visit updated", siteVisitService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<SiteVisitDtos.Response> updateStatus(@PathVariable Long id,
                                                            @Valid @RequestBody SiteVisitDtos.StatusRequest request) {
        return ApiResponse.ok("Site visit status updated", siteVisitService.updateStatus(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        siteVisitService.delete(id);
        return ApiResponse.ok("Site visit deleted", null);
    }
}
