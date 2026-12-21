/**
 * Auth Service API contract (PENDING backend Spring Boot Auth Service implementation).
 * All calls route through Spring Cloud API Gateway.
 */

import { API_PATHS } from "@/lib/constants";
import { env } from "@/lib/env";
import type {
  AuthResponse,
  AuthUser,
  ChangePasswordRequest,
  LoginRequest,
  RegisterCustomerRequest,
  UpdateProfileRequest,
} from "@/types";
import {
  apiClient,
  clearInMemoryAccessToken,
  setInMemoryAccessToken,
} from "./api-client";

export const authService = {
  async login(payload: LoginRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      API_PATHS.authLogin,
      payload,
      { skipAuth: true, skipUnauthorizedCallback: true }
    );
    if (env.authMode === "memory" && response.accessToken) {
      setInMemoryAccessToken(response.accessToken);
    }
    return response;
  },

  async register(payload: RegisterCustomerRequest): Promise<AuthResponse> {
    // Public registration never sends a role field; backend assigns CUSTOMER.
    const body: RegisterCustomerRequest = {
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      password: payload.password,
    };
    const response = await apiClient.post<AuthResponse>(
      API_PATHS.authRegister,
      body,
      { skipAuth: true, skipUnauthorizedCallback: true }
    );
    if (env.authMode === "memory" && response.accessToken) {
      setInMemoryAccessToken(response.accessToken);
    }
    return response;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post<void>(API_PATHS.authLogout, undefined, {
        skipUnauthorizedCallback: true,
      });
    } finally {
      clearInMemoryAccessToken();
    }
  },

  getCurrentUser(): Promise<AuthUser> {
    return apiClient.get<AuthUser>(API_PATHS.authMe, {
      skipUnauthorizedCallback: true,
    });
  },

  updateProfile(payload: UpdateProfileRequest): Promise<AuthUser> {
    return apiClient.put<AuthUser>(API_PATHS.authProfile, payload);
  },

  changePassword(payload: ChangePasswordRequest): Promise<void> {
    return apiClient.put<void>(API_PATHS.authPassword, payload);
  },
};
