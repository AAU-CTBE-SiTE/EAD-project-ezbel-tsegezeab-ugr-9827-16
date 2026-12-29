package com.stayease.reservationservice.config;

import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class HotelClientConfig {

    /**
     * Default non-load-balanced RestClient.Builder used by Spring AI (Ollama)
     * and any direct HTTP client targeting explicit host URLs such as localhost:11434.
     */
    @Bean
    @Primary
    public RestClient.Builder restClientBuilder() {
        SimpleClientHttpRequestFactory requestFactory =
                new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(10));
        requestFactory.setReadTimeout(Duration.ofSeconds(90));
        return RestClient.builder().requestFactory(requestFactory);
    }

    /**
     * Load-balanced RestClient.Builder strictly for Eureka service-discovery calls
     * (e.g. HotelServiceClient calling http://hotel-service).
     */
    @Bean("hotelLoadBalancedRestClientBuilder")
    @LoadBalanced
    public RestClient.Builder hotelLoadBalancedRestClientBuilder() {
        SimpleClientHttpRequestFactory requestFactory =
                new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(10));
        return RestClient.builder().requestFactory(requestFactory);
    }
}