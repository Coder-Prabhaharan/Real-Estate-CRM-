package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.TaskDtos;
import com.estatehub.crm.service.TaskService;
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

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public ApiResponse<PageResponse<TaskDtos.Response>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) Long agentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "dueDate") String sortBy,
            @RequestParam(defaultValue = "asc") String direction) {
        return ApiResponse.ok(taskService.list(q, status, priority, agentId, page, size, sortBy, direction));
    }

    @GetMapping("/{id}")
    public ApiResponse<TaskDtos.Response> get(@PathVariable Long id) {
        return ApiResponse.ok(taskService.get(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TaskDtos.Response>> create(@Valid @RequestBody TaskDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Task created successfully", taskService.create(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<TaskDtos.Response> update(@PathVariable Long id,
                                                 @Valid @RequestBody TaskDtos.Request request) {
        return ApiResponse.ok("Task updated successfully", taskService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<TaskDtos.Response> updateStatus(@PathVariable Long id,
                                                       @Valid @RequestBody TaskDtos.StatusRequest request) {
        return ApiResponse.ok("Task status updated", taskService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        taskService.delete(id);
        return ApiResponse.ok("Task deleted successfully", null);
    }
}
