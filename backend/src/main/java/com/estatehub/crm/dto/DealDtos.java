package com.estatehub.crm.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class DealDtos {

    private DealDtos() {
    }

    public record Request(
            @NotBlank(message = "Deal title is required")
            @Size(max = 180)
            String title,

            @NotNull(message = "Customer is required")
            Long customerId,

            @NotNull(message = "Property is required")
            Long propertyId,

            Long agentId,

            @NotNull(message = "Deal value is required")
            @DecimalMin(value = "0.0", inclusive = false, message = "Deal value must be greater than zero")
            BigDecimal dealValue,

            @DecimalMin(value = "0.0", message = "Advance payment cannot be negative")
            BigDecimal advancePayment,

            @Pattern(regexp = "^(?:NEW|NEGOTIATION|AGREEMENT|CLOSED_WON|CLOSED_LOST)$", message = "Invalid deal status")
            String status,

            LocalDate expectedCloseDate,

            @Size(max = 3000)
            String notes
    ) {
    }

    public record TransactionRequest(
            @NotNull(message = "Amount is required")
            @DecimalMin(value = "0.0", inclusive = false, message = "Amount must be greater than zero")
            BigDecimal amount,

            @NotBlank(message = "Transaction type is required")
            @Pattern(regexp = "^(?:ADVANCE|INSTALLMENT|FINAL|REFUND)$", message = "Invalid transaction type")
            String transactionType,

            @Pattern(regexp = "^(?:CASH|CHEQUE|BANK_TRANSFER|UPI|CARD|OTHER)$", message = "Invalid payment mode")
            String paymentMode,

            @NotNull(message = "Transaction date is required")
            LocalDate transactionDate,

            @Size(max = 80)
            String referenceNo,

            @Size(max = 300)
            String notes
    ) {
    }

    public record TransactionResponse(
            Long id,
            BigDecimal amount,
            String transactionType,
            String paymentMode,
            LocalDate transactionDate,
            String referenceNo,
            String notes,
            LocalDateTime createdAt
    ) {
    }

    public record Response(
            Long id,
            String dealCode,
            String title,
            Long customerId,
            String customerName,
            Long propertyId,
            String propertyTitle,
            Long agentId,
            String agentName,
            BigDecimal dealValue,
            BigDecimal advancePayment,
            BigDecimal remainingAmount,
            BigDecimal collectedAmount,
            String status,
            LocalDate expectedCloseDate,
            LocalDate closedDate,
            String notes,
            List<TransactionResponse> transactions,
            String createdByName,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:NEW|NEGOTIATION|AGREEMENT|CLOSED_WON|CLOSED_LOST)$", message = "Invalid deal status")
            String status,

            @Size(max = 500)
            String remarks
    ) {
    }
}
