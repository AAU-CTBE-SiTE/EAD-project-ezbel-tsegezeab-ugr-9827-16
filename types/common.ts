/**
 * Shared API & pagination DTOs compatible with Spring Boot / Spring Data JPA responses.
 */

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface PaginationParams {
  page?: number;
  size?: number;
  sort?: string;
}

/**
 * Structured error payload aligned with Spring Boot RFC 7807 / custom GlobalExceptionHandler.
 */
export interface ApiErrorResponse {
  timestamp?: string;
  status: number;
  error: string;
  message: string;
  path?: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}

export type SortDirection = "asc" | "desc";

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

export interface DateRange {
  from: string; // ISO date: YYYY-MM-DD
  to: string; // ISO date: YYYY-MM-DD
}
