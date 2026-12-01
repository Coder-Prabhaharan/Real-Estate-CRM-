package com.estatehub.crm.service;

import com.estatehub.crm.common.DomainConstants;
import com.estatehub.crm.dto.MetaDtos;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.PropertyRepository;
import org.springframework.stereotype.Service;

@Service
public class MetaService {

    private final PropertyRepository propertyRepository;
    private final EmployeeRepository employeeRepository;

    public MetaService(PropertyRepository propertyRepository, EmployeeRepository employeeRepository) {
        this.propertyRepository = propertyRepository;
        this.employeeRepository = employeeRepository;
    }

    public MetaDtos.OptionsResponse options() {
        return new MetaDtos.OptionsResponse(
                DomainConstants.ROLES,
                DomainConstants.PROPERTY_TYPES,
                DomainConstants.LISTING_TYPES,
                DomainConstants.PROPERTY_STATUSES,
                DomainConstants.FURNISHING_STATUSES,
                DomainConstants.LEAD_SOURCES,
                DomainConstants.LEAD_STATUSES,
                DomainConstants.PRIORITIES,
                DomainConstants.CUSTOMER_TYPES,
                DomainConstants.CUSTOMER_STATUSES,
                DomainConstants.EMPLOYEE_STATUSES,
                DomainConstants.FOLLOW_UP_TYPES,
                DomainConstants.TASK_STATUSES,
                DomainConstants.SITE_VISIT_STATUSES,
                DomainConstants.DEAL_STATUSES,
                DomainConstants.TRANSACTION_TYPES,
                DomainConstants.PAYMENT_MODES,
                propertyRepository.findDistinctCities(),
                employeeRepository.findDistinctDepartments()
        );
    }
}
