package com.estatehub.crm.security;

import com.estatehub.crm.entity.User;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;

    public CurrentUserService(UserRepository userRepository, EmployeeRepository employeeRepository) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
    }

    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResourceNotFoundException("Authenticated user not found");
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    public Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    public String getCurrentRole() {
        return getCurrentUser().getRole().getName();
    }

    public boolean hasRole(String role) {
        return role.equalsIgnoreCase(getCurrentRole());
    }

    public boolean isAdmin() {
        String role = getCurrentRole();
        return "SUPER_ADMIN".equals(role) || "ADMIN".equals(role);
    }

    public Long getCurrentEmployeeId() {
        return employeeRepository.findByUserId(getCurrentUserId())
                .map(employee -> employee.getId())
                .orElse(null);
    }
}
