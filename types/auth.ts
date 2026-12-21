/**
 * Auth Service DTO contracts (PENDING verification against Springdoc OpenAPI).
 */

export type UserRole = "ADMIN" | "RECEPTIONIST" | "CUSTOMER";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterCustomerRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

/**
 * Expected response from Auth Service.
 * When HttpOnly cookie mode is enabled on the API Gateway, `accessToken` may be omitted.
 */
export interface AuthResponse {
  user: AuthUser;
  accessToken?: string;
  tokenType?: "Bearer";
  expiresIn?: number;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
