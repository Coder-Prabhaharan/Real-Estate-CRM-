package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.PropertyDtos;
import com.estatehub.crm.service.PropertyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/properties")
public class PropertyController {

    private final PropertyService propertyService;

    public PropertyController(PropertyService propertyService) {
        this.propertyService = propertyService;
    }

    @GetMapping
    public ApiResponse<PageResponse<PropertyDtos.Response>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String listingType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer bedrooms,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {
        return ApiResponse.ok(propertyService.list(q, type, listingType, status, city, minPrice, maxPrice,
                bedrooms, page, size, sortBy, direction));
    }

    @GetMapping("/cities")
    public ApiResponse<List<String>> cities() {
        return ApiResponse.ok(propertyService.cities());
    }

    @GetMapping("/{id}")
    public ApiResponse<PropertyDtos.Response> get(@PathVariable Long id) {
        return ApiResponse.ok(propertyService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<PropertyDtos.Response>> create(
            @Valid @RequestBody PropertyDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Property created successfully", propertyService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<PropertyDtos.Response> update(@PathVariable Long id,
                                                     @Valid @RequestBody PropertyDtos.Request request) {
        return ApiResponse.ok("Property updated successfully", propertyService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<PropertyDtos.Response> updateStatus(@PathVariable Long id,
                                                           @Valid @RequestBody PropertyDtos.StatusRequest request) {
        return ApiResponse.ok("Property status updated", propertyService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        propertyService.delete(id);
        return ApiResponse.ok("Property deleted successfully", null);
    }

    @PostMapping(value = "/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<List<PropertyDtos.ImageResponse>> uploadImages(
            @PathVariable Long id, @RequestPart("files") MultipartFile[] files) {
        return ApiResponse.ok("Images uploaded successfully", propertyService.uploadImages(id, files));
    }

    @PatchMapping("/{id}/images/{imageId}/primary")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<List<PropertyDtos.ImageResponse>> setPrimaryImage(@PathVariable Long id,
                                                                         @PathVariable Long imageId) {
        return ApiResponse.ok("Primary image updated", propertyService.setPrimaryImage(id, imageId));
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<Void> deleteImage(@PathVariable Long id, @PathVariable Long imageId) {
        propertyService.deleteImage(id, imageId);
        return ApiResponse.ok("Image deleted successfully", null);
    }
}
