package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.FollowUpDtos;
import com.estatehub.crm.service.FollowUpService;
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
import java.util.List;

@RestController
@RequestMapping("/api/follow-ups")
public class FollowUpController {

    private final FollowUpService followUpService;

    public FollowUpController(FollowUpService followUpService) {
        this.followUpService = followUpService;
    }

    @GetMapping
    public ApiResponse<PageResponse<FollowUpDtos.Response>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long agentId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "followUpDate") String sortBy,
            @RequestParam(defaultValue = "asc") String direction) {
        return ApiResponse.ok(followUpService.list(q, status, type, agentId, from, to, page, size, sortBy, direction));
    }

    @GetMapping("/calendar")
    public ApiResponse<List<FollowUpDtos.Response>> calendar(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(followUpService.calendar(from, to));
    }

    @GetMapping("/{id}")
    public ApiResponse<FollowUpDtos.Response> get(@PathVariable Long id) {
        return ApiResponse.ok(followUpService.get(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FollowUpDtos.Response>> create(
            @Valid @RequestBody FollowUpDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Follow-up scheduled", followUpService.create(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<FollowUpDtos.Response> update(@PathVariable Long id,
                                                     @Valid @RequestBody FollowUpDtos.Request request) {
        return ApiResponse.ok("Follow-up updated", followUpService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<FollowUpDtos.Response> updateStatus(@PathVariable Long id,
                                                           @Valid @RequestBody FollowUpDtos.StatusRequest request) {
        return ApiResponse.ok("Follow-up status updated", followUpService.updateStatus(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        followUpService.delete(id);
        return ApiResponse.ok("Follow-up deleted", null);
    }
}
