package com.estatehub.crm.dto;

import com.estatehub.crm.common.DomainConstants;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class PropertyDtos {

    private PropertyDtos() {
    }

    public record Request(
            @NotBlank(message = "Property title is required")
            @Size(max = 200, message = "Title cannot exceed 200 characters")
            String title,

            @NotBlank(message = "Property type is required")
            @Pattern(regexp = "^(?:APARTMENT|INDEPENDENT_HOUSE|VILLA|RESIDENTIAL_LAND|COMMERCIAL|OFFICE_SPACE|SHOP|AGRICULTURAL_LAND)$",
                    message = "Invalid property type")
            String propertyType,

            @NotBlank(message = "Listing type is required")
            @Pattern(regexp = "^(?:SALE|RENT)$", message = "Listing type must be SALE or RENT")
            String listingType,

            @Size(max = 5000, message = "Description is too long")
            String description,

            @NotNull(message = "Price is required")
            @DecimalMin(value = "0.0", inclusive = false, message = "Price must be greater than zero")
            BigDecimal price,

            @DecimalMin(value = "0.0", message = "Negotiable price cannot be negative")
            BigDecimal negotiablePrice,

            @Min(value = 0, message = "Bedrooms cannot be negative")
            Integer bedrooms,

            @Min(value = 0, message = "Bathrooms cannot be negative")
            Integer bathrooms,

            @DecimalMin(value = "0.0", message = "Built-up area cannot be negative")
            BigDecimal builtUpArea,

            @DecimalMin(value = "0.0", message = "Land area cannot be negative")
            BigDecimal landArea,

            @Size(max = 30) String facingDirection,

            @Min(value = 0, message = "Property age cannot be negative")
            Integer propertyAge,

            @Pattern(regexp = "^(?:UNFURNISHED|SEMI_FURNISHED|FURNISHED)$", message = "Invalid furnishing status")
            String furnishingStatus,

            @NotBlank(message = "Address is required")
            @Size(max = 400)
            String address,

            @NotBlank(message = "City is required")
            @Size(max = 80)
            String city,

            @NotBlank(message = "State is required")
            @Size(max = 80)
            String state,

            @NotBlank(message = "Pincode is required")
            @Pattern(regexp = "^[1-9][0-9]{5}$", message = "Enter a valid 6 digit pincode")
            String pincode,

            @Size(max = 500) String googleMapsLocation,

            @Pattern(regexp = "^(?:AVAILABLE|RESERVED|SOLD|RENTED|INACTIVE)$", message = "Invalid property status")
            String status,

            List<@Size(max = 500) String> imageUrls
    ) {
    }

    public record ImageResponse(Long id, String imageUrl, boolean isPrimary) {
    }

    public record Response(
            Long id,
            String propertyCode,
            String title,
            String propertyType,
            String propertyTypeLabel,
            String listingType,
            String description,
            BigDecimal price,
            BigDecimal negotiablePrice,
            Integer bedrooms,
            Integer bathrooms,
            BigDecimal builtUpArea,
            BigDecimal landArea,
            String facingDirection,
            Integer propertyAge,
            String furnishingStatus,
            String address,
            String city,
            String state,
            String pincode,
            String googleMapsLocation,
            String status,
            String primaryImageUrl,
            List<ImageResponse> images,
            String createdByName,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:AVAILABLE|RESERVED|SOLD|RENTED|INACTIVE)$", message = "Invalid property status")
            String status
    ) {
    }

    public record OptionResponse(List<String> propertyTypes, List<String> listingTypes, List<String> statuses,
                                 List<String> furnishingStatuses, List<String> cities) {
    }

    public static String labelOf(String value) {
        return DomainConstants.label(value);
    }
}
