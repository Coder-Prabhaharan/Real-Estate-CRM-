package com.estatehub.crm.service;

import com.estatehub.crm.repository.CustomerRepository;
import com.estatehub.crm.repository.DealRepository;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.LeadRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.repository.SiteVisitRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

/**
 * Generates human readable, gap-safe business codes.
 */
@Service
public class CodeGenerator {

    private final PropertyRepository propertyRepository;
    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final DealRepository dealRepository;
    private final SiteVisitRepository siteVisitRepository;
    private final EmployeeRepository employeeRepository;

    public CodeGenerator(PropertyRepository propertyRepository, LeadRepository leadRepository,
                         CustomerRepository customerRepository, DealRepository dealRepository,
                         SiteVisitRepository siteVisitRepository, EmployeeRepository employeeRepository) {
        this.propertyRepository = propertyRepository;
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.dealRepository = dealRepository;
        this.siteVisitRepository = siteVisitRepository;
        this.employeeRepository = employeeRepository;
    }

    private int year() {
        return LocalDate.now().getYear();
    }

    private String next(String prefix, long sequence) {
        return String.format("%s-%d-%03d", prefix, year(), sequence + 1);
    }

    public synchronized String nextPropertyCode() {
        return next("PR", propertyRepository.findMaxCodeSequence());
    }

    public synchronized String nextLeadCode() {
        return next("LD", leadRepository.findMaxCodeSequence());
    }

    public synchronized String nextCustomerCode() {
        return next("CU", customerRepository.findMaxCodeSequence());
    }

    public synchronized String nextDealCode() {
        return next("DL", dealRepository.findMaxCodeSequence());
    }

    public synchronized String nextVisitCode() {
        return next("SV", siteVisitRepository.findMaxCodeSequence());
    }

    public synchronized String nextEmployeeCode() {
        long max = employeeRepository.count();
        return String.format("EMP-%03d", max + 1);
    }
}
