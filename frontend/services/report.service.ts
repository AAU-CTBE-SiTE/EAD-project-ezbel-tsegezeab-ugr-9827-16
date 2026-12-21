/**
 * Reports & Analytics API contract (PENDING backend Reservation/Reporting Service implementation).
 */

import { API_PATHS } from "@/lib/constants";
import { buildQueryString } from "@/lib/utils";
import type {
  AnalyticsReportDto,
  DashboardSummaryDto,
  ReportFilterParams,
} from "@/types";
import { apiClient } from "./api-client";

export const reportService = {
  getDashboardSummary(): Promise<DashboardSummaryDto> {
    return apiClient.get<DashboardSummaryDto>(API_PATHS.reportsDashboard);
  },

  getAnalytics(params: ReportFilterParams): Promise<AnalyticsReportDto> {
    const qs = buildQueryString({ from: params.from, to: params.to });
    return apiClient.get<AnalyticsReportDto>(`${API_PATHS.reportsAnalytics}${qs}`);
  },
};
