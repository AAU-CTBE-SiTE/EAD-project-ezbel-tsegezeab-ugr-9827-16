import type { ReservationStatus, RoomCategory, RoomStatus, UserRole } from "@/types";

export const APP_ROUTES = {
  home: "/",
  rooms: "/rooms",
  about: "/about",
  amenities: "/amenities",
  contact: "/contact",
  login: "/login",
  register: "/register",
  unauthorized: "/unauthorized",
  // Customer portal (Phase 12)
  customerReservations: "/my-reservations",
  customerProfile: "/profile",
  // Administration & Operations dashboard (Phases 4–11)
  dashboard: "/dashboard",
  dashboardRooms: "/dashboard/rooms",
  dashboardReservations: "/dashboard/reservations",
  dashboardGuests: "/dashboard/guests",
  dashboardStaff: "/dashboard/staff",
  dashboardReports: "/dashboard/reports",
  dashboardAiAssistant: "/dashboard/ai-assistant",
  dashboardSettings: "/dashboard/settings",
} as const;

export const API_PATHS = {
  // Auth Service (via API Gateway)
  authLogin: "/api/v1/auth/login",
  authRegister: "/api/v1/auth/register",
  authLogout: "/api/v1/auth/logout",
  authMe: "/api/v1/auth/me",
  authProfile: "/api/v1/auth/profile",
  authPassword: "/api/v1/auth/password",
  // Staff management (Auth/User Service via API Gateway)
  staff: "/api/v1/staff",
  // Hotel Service (via API Gateway)
  rooms: "/api/v1/rooms",
  roomImages: "/api/v1/rooms/images",
  roomTypes: "/api/v1/room-types",
  settingsProperty: "/api/v1/settings/property",
  settingsPreferences: "/api/v1/settings/preferences",
  // Reservation Service (via API Gateway)
  reservations: "/api/v1/reservations",
  myReservations: "/api/v1/reservations/me",
  unavailableRooms: "/api/v1/reservations/unavailable-rooms",
  guests: "/api/v1/guests",
  reportsDashboard: "/api/v1/reports/dashboard",
  reportsAnalytics: "/api/v1/reports/analytics",
  // AI Service (Spring AI + Ollama via API Gateway)
  aiChat: "/api/v1/ai/chat",
} as const;

export const ROOM_CATEGORY_LABELS: Record<RoomCategory, string> = {
  SINGLE: "Single",
  DOUBLE: "Double",
  DELUXE: "Deluxe",
  SUITE: "Suite",
};

export const ROOM_STATUS_LABELS: Record<RoomStatus, string> = {
  AVAILABLE: "Available",
  OCCUPIED: "Occupied",
  MAINTENANCE: "Maintenance",
  INACTIVE: "Inactive",
};

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked In",
  CHECKED_OUT: "Checked Out",
  CANCELLED: "Cancelled",
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrator",
  RECEPTIONIST: "Receptionist",
  CUSTOMER: "Guest",
};

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export const PUBLIC_NAV_ITEMS = [
  { label: "Home", href: "/#home", sectionId: "home", routePrefix: "/" },
  { label: "Our Rooms", href: "/#rooms", sectionId: "rooms", routePrefix: "/rooms" },
  { label: "About Us", href: "/#about", sectionId: "about", routePrefix: "/about" },
  { label: "Amenities", href: "/#amenities", sectionId: "amenities", routePrefix: "/amenities" },
  { label: "Contact", href: "/#contact", sectionId: "contact", routePrefix: "/contact" },
] as const;

export interface DashboardNavItem {
  label: string;
  href: string;
  icon:
    | "overview"
    | "rooms"
    | "reservations"
    | "guests"
    | "staff"
    | "reports"
    | "ai"
    | "settings";
  roles: readonly UserRole[];
  implemented: boolean;
}

export const DASHBOARD_NAV_ITEMS: readonly DashboardNavItem[] = [
  {
    label: "Overview",
    href: APP_ROUTES.dashboard,
    icon: "overview",
    roles: ["ADMIN", "RECEPTIONIST"],
    implemented: true,
  },
  {
    label: "Rooms",
    href: APP_ROUTES.dashboardRooms,
    icon: "rooms",
    roles: ["ADMIN", "RECEPTIONIST"],
    implemented: true,
  },
  {
    label: "Reservations",
    href: APP_ROUTES.dashboardReservations,
    icon: "reservations",
    roles: ["ADMIN", "RECEPTIONIST"],
    implemented: true,
  },
  {
    label: "Guests",
    href: APP_ROUTES.dashboardGuests,
    icon: "guests",
    roles: ["ADMIN", "RECEPTIONIST"],
    implemented: true,
  },
  {
    label: "Staff",
    href: APP_ROUTES.dashboardStaff,
    icon: "staff",
    roles: ["ADMIN"],
    implemented: true,
  },
  {
    label: "Reports",
    href: APP_ROUTES.dashboardReports,
    icon: "reports",
    roles: ["ADMIN"],
    implemented: true,
  },
  {
    label: "AI Assistant",
    href: APP_ROUTES.dashboardAiAssistant,
    icon: "ai",
    roles: ["ADMIN", "RECEPTIONIST"],
    implemented: true,
  },
  {
    label: "Settings",
    href: APP_ROUTES.dashboardSettings,
    icon: "settings",
    roles: ["ADMIN"],
    implemented: true,
  },
];
