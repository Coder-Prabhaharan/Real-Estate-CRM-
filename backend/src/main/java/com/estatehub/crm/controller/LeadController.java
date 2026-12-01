package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.LeadDtos;
import com.estatehub.crm.service.LeadService;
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
@RequestMapping("/api/leads")
public class LeadController {

    private final LeadService leadService;

    public LeadController(LeadService leadService) {
        this.leadService = leadService;
    }

    @GetMapping
    public ApiResponse<PageResponse<LeadDtos.Response>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String source,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) Long agentId,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        return ApiResponse.ok(leadService.list(q, status, source, priority, agentId, type, from, to,
                page, size, sortBy, direction));
    }

    @GetMapping("/{id}")
    public ApiResponse<LeadDtos.DetailResponse> get(@PathVariable Long id) {
        return ApiResponse.ok(leadService.get(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<LeadDtos.Response>> create(@Valid @RequestBody LeadDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Lead created successfully", leadService.create(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<LeadDtos.Response> update(@PathVariable Long id,
                                                 @Valid @RequestBody LeadDtos.Request request) {
        return ApiResponse.ok("Lead updated successfully", leadService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<LeadDtos.Response> updateStatus(@PathVariable Long id,
                                                       @Valid @RequestBody LeadDtos.StatusRequest request) {
        return ApiResponse.ok("Lead status updated", leadService.updateStatus(id, request));
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<LeadDtos.Response> assign(@PathVariable Long id,
                                                 @Valid @RequestBody LeadDtos.AssignRequest request) {
        return ApiResponse.ok("Lead assigned successfully", leadService.assign(id, request));
    }

    @PostMapping("/{id}/notes")
    public ApiResponse<LeadDtos.Response> addNote(@PathVariable Long id,
                                                  @Valid @RequestBody LeadDtos.NoteRequest request) {
        return ApiResponse.ok("Note added", leadService.addNote(id, request.note()));
    }

    @PostMapping("/{id}/convert")
    public ApiResponse<com.estatehub.crm.dto.CustomerDtos.Response> convert(
            @PathVariable Long id, @RequestBody(required = false) LeadDtos.ConvertRequest request) {
        return ApiResponse.ok("Lead converted to a customer", leadService.convert(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        leadService.delete(id);
        return ApiResponse.ok("Lead deleted successfully", null);
    }
}
