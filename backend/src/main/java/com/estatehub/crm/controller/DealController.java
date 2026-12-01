package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.DealDtos;
import com.estatehub.crm.service.DealService;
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

import java.time.LocalDate;

@RestController
@RequestMapping("/api/deals")
public class DealController {

    private final DealService dealService;

    public DealController(DealService dealService) {
        this.dealService = dealService;
    }

    @GetMapping
    public ApiResponse<PageResponse<DealDtos.Response>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long agentId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        return ApiResponse.ok(dealService.list(q, status, agentId, from, to, page, size, sortBy, direction));
    }

    @GetMapping("/{id}")
    public ApiResponse<DealDtos.Response> get(@PathVariable Long id) {
        return ApiResponse.ok(dealService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<DealDtos.Response>> create(@Valid @RequestBody DealDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Deal created successfully", dealService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<DealDtos.Response> update(@PathVariable Long id,
                                                 @Valid @RequestBody DealDtos.Request request) {
        return ApiResponse.ok("Deal updated successfully", dealService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<DealDtos.Response> updateStatus(@PathVariable Long id,
                                                       @Valid @RequestBody DealDtos.StatusRequest request) {
        return ApiResponse.ok("Deal status updated", dealService.updateStatus(id, request));
    }

    @PostMapping("/{id}/transactions")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<DealDtos.Response> addTransaction(@PathVariable Long id,
                                                         @Valid @RequestBody DealDtos.TransactionRequest request) {
        return ApiResponse.ok("Payment recorded", dealService.addTransaction(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        dealService.delete(id);
        return ApiResponse.ok("Deal deleted successfully", null);
    }
}
