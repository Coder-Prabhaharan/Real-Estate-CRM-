package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.TaskDtos;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.Task;
import com.estatehub.crm.entity.User;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.TaskRepository;
import com.estatehub.crm.repository.UserRepository;
import com.estatehub.crm.security.CurrentUserService;
import com.estatehub.crm.util.TimeUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.function.Function;

@Service
public class TaskService {

    private static final Set<String> SORTABLE = Set.of("dueDate", "createdAt", "title", "priority", "status");

    private final TaskRepository taskRepository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;
    private final ActivityLogService activityLogService;

    public TaskService(TaskRepository taskRepository, EmployeeRepository employeeRepository,
                       UserRepository userRepository, CurrentUserService currentUserService,
                       NotificationService notificationService, ActivityLogService activityLogService) {
        this.taskRepository = taskRepository;
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskDtos.Response> list(String q, String status, String priority, Long agentId,
                                                int page, int size, String sortBy, String direction) {
        Long scopedAgent = resolveAgentScope(agentId);
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        Page<Task> result = taskRepository.search(blankToNull(q), blankToNull(status), blankToNull(priority),
                scopedAgent, pageable);
        Page<TaskDtos.Response> mapped = result.map(this::mapOne);
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public TaskDtos.Response get(Long id) {
        Task task = findTask(id);
        assertCanView(task);
        return mapOne(task);
    }

    @Transactional
    public TaskDtos.Response create(TaskDtos.Request request) {
        Task task = new Task();
        task.setCreatedBy(currentUserService.getCurrentUserId());
        apply(task, request);
        if (currentUserService.hasRole("SALES_AGENT")) {
            task.setAssignedTo(employeeRepository.findById(requireOwnEmployeeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee profile not linked")));
        }
        task = taskRepository.save(task);

        if (task.getAssignedTo() != null && task.getAssignedTo().getUser() != null
                && !task.getAssignedTo().getUser().getId().equals(currentUserService.getCurrentUserId())) {
            notificationService.notifyUser(task.getAssignedTo().getUser(), "New task assigned",
                    task.getTitle() + " is due on " + TimeUtils.formatDateTime(task.getDueDate()) + ".",
                    "TASK", "TASK", task.getId());
        }
        activityLogService.log("CREATE", "TASK", task.getId(), "Created task: " + task.getTitle() + ".");
        return mapOne(task);
    }

    @Transactional
    public TaskDtos.Response update(Long id, TaskDtos.Request request) {
        Task task = findTask(id);
        assertCanView(task);
        apply(task, request);
        taskRepository.save(task);
        activityLogService.log("UPDATE", "TASK", task.getId(), "Updated task: " + task.getTitle() + ".");
        return mapOne(task);
    }

    @Transactional
    public TaskDtos.Response updateStatus(Long id, String status) {
        Task task = findTask(id);
        assertCanView(task);
        task.setStatus(status.toUpperCase());
        taskRepository.save(task);
        activityLogService.log("STATUS_CHANGE", "TASK", task.getId(),
                "Task '" + task.getTitle() + "' marked " + status + ".");
        return mapOne(task);
    }

    @Transactional
    public void delete(Long id) {
        Task task = findTask(id);
        assertCanView(task);
        taskRepository.delete(task);
        activityLogService.log("DELETE", "TASK", id, "Deleted task: " + task.getTitle() + ".");
    }

    private void apply(Task task, TaskDtos.Request request) {
        task.setTitle(request.title().trim());
        task.setDescription(request.description());
        task.setDueDate(request.dueDate());
        task.setPriority(request.priority() == null ? "MEDIUM" : request.priority());
        task.setStatus(request.status() == null ? "PENDING" : request.status());
        task.setAssignedTo(request.assignedToId() == null ? null
                : employeeRepository.findById(request.assignedToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", request.assignedToId())));
    }

    private TaskDtos.Response mapOne(Task task) {
        TaskDtos.Response base = ApiMappers.toTask(task);
        String createdByName = task.getCreatedBy() == null ? null
                : userRepository.findById(task.getCreatedBy()).map(User::getFullName).orElse(null);
        return new TaskDtos.Response(base.id(), base.title(), base.description(), base.assignedToId(),
                base.assignedToName(), base.dueDate(), base.priority(), base.status(), base.overdue(),
                createdByName, base.createdAt());
    }

    private Task findTask(Long id) {
        return taskRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Task", id));
    }

    private void assertCanView(Task task) {
        if (!currentUserService.hasRole("SALES_AGENT")) return;
        Long ownId = requireOwnEmployeeId();
        if (task.getAssignedTo() == null || !task.getAssignedTo().getId().equals(ownId)) {
            throw new AccessDeniedException("This task is not assigned to you");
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
        String field = sortBy == null || !SORTABLE.contains(sortBy) ? "dueDate" : sortBy;
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(dir, field));
    }
}
