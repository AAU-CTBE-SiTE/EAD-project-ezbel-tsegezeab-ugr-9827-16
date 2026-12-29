package com.stayease.hotelservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "property_settings")
public class PropertySettings {

    @Id
    private Long id = 1L;

    @Column(nullable = false, length = 150)
    private String hotelName = "StayEase";

    @Column(nullable = false, length = 150)
    private String tagline = "A Stay to Remember";

    @Column(nullable = false, length = 1000)
    private String description = "A serene boutique hotel crafted for calm stays and genuine hospitality.";

    @Column(nullable = false, length = 150)
    private String email = "reservations@stayease.local";

    @Column(nullable = false, length = 40)
    private String phone = "";

    @Column(nullable = false, length = 250)
    private String address = "";

    @Column(nullable = false, length = 100)
    private String city = "Addis Ababa";

    @Column(nullable = false, length = 100)
    private String country = "Ethiopia";

    @Column(nullable = false, length = 10)
    private String checkInTime = "14:00";

    @Column(nullable = false, length = 10)
    private String checkOutTime = "12:00";

    @Column(nullable = false, length = 10)
    private String currency = "USD";

    @Column(nullable = false, length = 64)
    private String timezone = "Africa/Addis_Ababa";

    public PropertySettings() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getHotelName() { return hotelName; }
    public void setHotelName(String hotelName) { this.hotelName = hotelName; }

    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }

    public String getCheckInTime() { return checkInTime; }
    public void setCheckInTime(String checkInTime) { this.checkInTime = checkInTime; }

    public String getCheckOutTime() { return checkOutTime; }
    public void setCheckOutTime(String checkOutTime) { this.checkOutTime = checkOutTime; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
}
