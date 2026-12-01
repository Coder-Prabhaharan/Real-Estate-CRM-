package com.estatehub.crm.service;

import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.PropertyDtos;
import com.estatehub.crm.entity.Property;
import com.estatehub.crm.entity.PropertyImage;
import com.estatehub.crm.entity.User;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.DealRepository;
import com.estatehub.crm.repository.PropertyRepository;
import com.estatehub.crm.repository.UserRepository;
import com.estatehub.crm.security.CurrentUserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PropertyService {

    private static final Set<String> SORTABLE = Set.of(
            "createdAt", "updatedAt", "price", "title", "city", "status", "propertyType", "bedrooms", "builtUpArea");

    private final PropertyRepository propertyRepository;
    private final DealRepository dealRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final CodeGenerator codeGenerator;
    private final FileStorageService fileStorageService;
    private final ActivityLogService activityLogService;

    @Value("${app.max-images-per-property:10}")
    private int maxImages;

    public PropertyService(PropertyRepository propertyRepository, DealRepository dealRepository,
                           UserRepository userRepository, CurrentUserService currentUserService,
                           CodeGenerator codeGenerator, FileStorageService fileStorageService,
                           ActivityLogService activityLogService) {
        this.propertyRepository = propertyRepository;
        this.dealRepository = dealRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.codeGenerator = codeGenerator;
        this.fileStorageService = fileStorageService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<PropertyDtos.Response> list(String q, String type, String listingType, String status,
                                                    String city, BigDecimal minPrice, BigDecimal maxPrice,
                                                    Integer bedrooms, int page, int size,
                                                    String sortBy, String direction) {
        Pageable pageable = pageRequest(page, size, sortBy, direction);
        Page<Property> result = propertyRepository.search(
                blankToNull(q), blankToNull(type), blankToNull(listingType), blankToNull(status),
                blankToNull(city), minPrice, maxPrice, bedrooms, pageable);

        Map<Long, String> userNames = resolveUserNames(result.getContent());
        Page<PropertyDtos.Response> mapped = result.map(property ->
                ApiMappers.toProperty(property, userNames.get(property.getCreatedBy())));
        return PageResponse.from(mapped, Function.identity());
    }

    @Transactional(readOnly = true)
    public PropertyDtos.Response get(Long id) {
        Property property = findProperty(id);
        String createdByName = property.getCreatedBy() == null ? null
                : userRepository.findById(property.getCreatedBy()).map(User::getFullName).orElse(null);
        return ApiMappers.toProperty(property, createdByName);
    }

    @Transactional(readOnly = true)
    public Property getEntity(Long id) {
        return findProperty(id);
    }

    @Transactional
    public PropertyDtos.Response create(PropertyDtos.Request request) {
        Property property = new Property();
        property.setPropertyCode(codeGenerator.nextPropertyCode());
        apply(property, request);
        property.setCreatedBy(currentUserService.getCurrentUserId());

        if (property.getImages().size() > maxImages) {
            throw new BadRequestException("A property can have at most " + maxImages + " images");
        }

        property = propertyRepository.save(property);
        activityLogService.log("CREATE", "PROPERTY", property.getId(),
                "Created property " + property.getPropertyCode() + " — " + property.getTitle() + ".");

        return ApiMappers.toProperty(property, currentUserService.getCurrentUser().getFullName());
    }

    @Transactional
    public PropertyDtos.Response update(Long id, PropertyDtos.Request request) {
        Property property = findProperty(id);
        apply(property, request);
        propertyRepository.save(property);

        activityLogService.log("UPDATE", "PROPERTY", property.getId(),
                "Updated property " + property.getPropertyCode() + " — " + property.getTitle() + ".");
        return ApiMappers.toProperty(property, null);
    }

    @Transactional
    public PropertyDtos.Response updateStatus(Long id, String status) {
        Property property = findProperty(id);
        String previous = property.getStatus();
        property.setStatus(status.toUpperCase());
        propertyRepository.save(property);

        activityLogService.log("STATUS_CHANGE", "PROPERTY", property.getId(),
                "Property " + property.getPropertyCode() + " status changed from " + previous + " to " + status + ".");
        return ApiMappers.toProperty(property, null);
    }

    @Transactional
    public void delete(Long id) {
        Property property = findProperty(id);
        if (dealRepository.existsByPropertyId(id)) {
            throw new BadRequestException("This property is linked to one or more deals and cannot be deleted. Mark it INACTIVE instead.");
        }
        String code = property.getPropertyCode();
        property.getImages().forEach(image -> fileStorageService.deleteByUrl(image.getImageUrl()));
        propertyRepository.delete(property);
        activityLogService.log("DELETE", "PROPERTY", id, "Deleted property " + code + ".");
    }

    @Transactional
    public List<PropertyDtos.ImageResponse> uploadImages(Long propertyId, MultipartFile[] files) {
        Property property = findProperty(propertyId);
        if (files == null || files.length == 0) {
            throw new BadRequestException("Please choose at least one image");
        }
        if (property.getImages().size() + files.length > maxImages) {
            throw new BadRequestException("A property can have at most " + maxImages + " images");
        }

        for (MultipartFile file : files) {
            String url = fileStorageService.storePropertyImage(file);
            boolean primary = property.getImages().isEmpty();
            property.addImage(new PropertyImage(property, url, primary));
        }
        propertyRepository.save(property);

        activityLogService.log("UPLOAD", "PROPERTY", propertyId,
                "Uploaded " + files.length + " image(s) for " + property.getPropertyCode() + ".");
        return property.getImages().stream()
                .map(image -> new PropertyDtos.ImageResponse(image.getId(), image.getImageUrl(), image.isPrimary()))
                .toList();
    }

    @Transactional
    public List<PropertyDtos.ImageResponse> setPrimaryImage(Long propertyId, Long imageId) {
        Property property = findProperty(propertyId);
        boolean found = false;
        for (PropertyImage image : property.getImages()) {
            boolean primary = image.getId().equals(imageId);
            image.setPrimary(primary);
            found = found || primary;
        }
        if (!found) {
            throw new ResourceNotFoundException("Property image", imageId);
        }
        propertyRepository.save(property);
        return property.getImages().stream()
                .map(image -> new PropertyDtos.ImageResponse(image.getId(), image.getImageUrl(), image.isPrimary()))
                .toList();
    }

    @Transactional
    public void deleteImage(Long propertyId, Long imageId) {
        Property property = findProperty(propertyId);
        PropertyImage target = property.getImages().stream()
                .filter(image -> image.getId().equals(imageId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Property image", imageId));

        boolean wasPrimary = target.isPrimary();
        property.getImages().remove(target);
        fileStorageService.deleteByUrl(target.getImageUrl());

        if (wasPrimary && !property.getImages().isEmpty()) {
            property.getImages().get(0).setPrimary(true);
        }
        propertyRepository.save(property);
        activityLogService.log("DELETE", "PROPERTY_IMAGE", imageId,
                "Deleted an image from " + property.getPropertyCode() + ".");
    }

    @Transactional(readOnly = true)
    public List<String> cities() {
        return propertyRepository.findDistinctCities();
    }

    private Property findProperty(Long id) {
        return propertyRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Property", id));
    }

    private void apply(Property property, PropertyDtos.Request request) {
        property.setTitle(request.title().trim());
        property.setPropertyType(request.propertyType());
        property.setListingType(request.listingType());
        property.setDescription(request.description());
        property.setPrice(request.price());
        property.setNegotiablePrice(request.negotiablePrice());
        property.setBedrooms(request.bedrooms());
        property.setBathrooms(request.bathrooms());
        property.setBuiltUpArea(request.builtUpArea());
        property.setLandArea(request.landArea());
        property.setFacingDirection(request.facingDirection());
        property.setPropertyAge(request.propertyAge());
        property.setFurnishingStatus(request.furnishingStatus());
        property.setAddress(request.address().trim());
        property.setCity(request.city().trim());
        property.setState(request.state().trim());
        property.setPincode(request.pincode());
        property.setGoogleMapsLocation(request.googleMapsLocation());
        property.setStatus(request.status() == null ? "AVAILABLE" : request.status());

        if (request.imageUrls() != null) {
            List<String> urls = request.imageUrls().stream()
                    .filter(url -> url != null && !url.isBlank())
                    .map(String::trim)
                    .filter(url -> url.startsWith("/uploads/") || url.startsWith("http://") || url.startsWith("https://"))
                    .distinct()
                    .limit(maxImages)
                    .toList();
            property.getImages().clear();
            for (int i = 0; i < urls.size(); i++) {
                property.addImage(new PropertyImage(property, urls.get(i), i == 0));
            }
        }
    }

    private Map<Long, String> resolveUserNames(List<Property> properties) {
        List<Long> ids = properties.stream()
                .map(Property::getCreatedBy)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        return userRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(User::getId, User::getFullName));
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Pageable pageRequest(int page, int size, String sortBy, String direction) {
        String field = sortBy == null || !SORTABLE.contains(sortBy) ? "createdAt" : sortBy;
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(dir, field));
    }

    @Transactional(readOnly = true)
    public List<PropertyDtos.Response> allOptions() {
        List<Property> properties = propertyRepository.findAllByOrderByTitleAsc();
        Map<Long, String> userNames = resolveUserNames(properties);
        return properties.stream().map(property -> ApiMappers.toProperty(property,
                userNames.get(property.getCreatedBy()))).collect(Collectors.toCollection(ArrayList::new));
    }
}
