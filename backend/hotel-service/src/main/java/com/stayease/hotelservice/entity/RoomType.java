package com.stayease.hotelservice.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Entity
@Table(name = "room_types")
public class RoomType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Room type name is required")
    @Size(max = 100, message = "Room type name cannot exceed 100 characters")
    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Size(max = 500, message = "Description cannot exceed 500 characters")
    @Column(length = 500)
    private String description;

    @Min(value = 1, message = "Maximum occupancy must be at least 1")
    @Column(nullable = false)
    private Integer maxOccupancy;

    @DecimalMin(value = "0.0", inclusive = false,
            message = "Base price must be greater than zero")
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    public RoomType() {
    }

    public RoomType(String name, String description,
                    Integer maxOccupancy, BigDecimal basePrice) {
        this.name = name;
        this.description = description;
        this.maxOccupancy = maxOccupancy;
        this.basePrice = basePrice;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getMaxOccupancy() {
        return maxOccupancy;
    }

    public void setMaxOccupancy(Integer maxOccupancy) {
        this.maxOccupancy = maxOccupancy;
    }

    public BigDecimal getBasePrice() {
        return basePrice;
    }

    public void setBasePrice(BigDecimal basePrice) {
        this.basePrice = basePrice;
    }
}