/**
 * Reporting & Analytics DTO contracts (PENDING verification against Springdoc OpenAPI).
 */

import type { ReservationStatus } from "./reservation";
import type { RoomCategory } from "./room";

export interface DashboardSummaryDto {
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  maintenanceRooms: number;
  pendingReservations: number;
  confirmedReservations: number;
  todaysCheckIns: number;
  todaysCheckOuts: number;
  occupancyRate: number;
  monthlyRevenue: number;
  currency: string;
}

export interface RevenueTrendPointDto {
  date: string;
  revenue: number;
  bookingsCount: number;
}

export interface CategoryPerformanceDto {
  category: RoomCategory;
  bookingsCount: number;
  revenue: number;
  occupancyRate: number;
}

export interface StatusDistributionDto {
  status: ReservationStatus;
  count: number;
  percentage: number;
}

export interface AnalyticsReportDto {
  from: string;
  to: string;
  currency: string;
  occupancyRate: number;
  totalRevenue: number;
  totalReservations: number;
  averageDailyRate: number;
  revenueTrends: RevenueTrendPointDto[];
  categoryPerformance: CategoryPerformanceDto[];
  statusDistribution: StatusDistributionDto[];
}

export interface ReportFilterParams {
  from: string;
  to: string;
}
