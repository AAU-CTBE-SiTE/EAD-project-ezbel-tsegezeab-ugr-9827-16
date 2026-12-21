import type { RoomCategory } from "@/types";

/**
 * Static editorial copy and local photography paths for the StayEase public website.
 * NOTE: Live room inventory, pricing, availability, and property contact details
 * come strictly from the Spring Boot backend APIs via the API Gateway.
 */

export const PUBLIC_IMAGES = {
  heroCourtyard: "/images/spa-courtyard.jpg",
  welcomeLobby: "/images/lobby-hero.jpg",
  philosophyPool: "/images/spa-courtyard.jpg",
  singleRoom: "/images/room-single.jpg",
  doubleRoom: "/images/room-double.jpg",
  authBedroom: "/images/room-double.jpg",
} as const;

export const HERO_TRUST_ITEMS = [
  { id: "stays", label: "Thoughtfully designed stays", icon: "leaf" as const },
  {
    id: "hospitality",
    label: "Hospitality from the heart",
    icon: "heart" as const,
  },
  {
    id: "moments",
    label: "Extraordinary little moments",
    icon: "sparkles" as const,
  },
] as const;

export interface EditorialRoomCategory {
  category: RoomCategory;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  highlights: readonly string[];
}

export const FEATURED_ROOM_CATEGORIES: readonly EditorialRoomCategory[] = [
  {
    category: "DELUXE",
    eyebrow: "A LITTLE EVERYDAY LUXURY",
    title: "Deluxe Room",
    description:
      "A serene retreat with soft textures, warm light, and thoughtful comforts designed to help you unwind.",
    image: PUBLIC_IMAGES.doubleRoom,
    highlights: ["Plush bedding", "Natural light", "Work nook"],
  },
  {
    category: "SUITE",
    eyebrow: "SPACE TO SLOW DOWN",
    title: "Premium Suite",
    description:
      "Generously proportioned spaces featuring relaxed lounge areas and calm architectural finishes.",
    image: PUBLIC_IMAGES.welcomeLobby,
    highlights: ["Lounge seating", "Elevated comfort", "Quiet wing"],
  },
  {
    category: "SINGLE",
    eyebrow: "QUIET SIMPLICITY",
    title: "Single Room",
    description:
      "An intimate, minimalist sanctuary tailored for solo travelers seeking clarity, rest, and ease.",
    image: PUBLIC_IMAGES.singleRoom,
    highlights: ["Calm atmosphere", "Writing desk", "Crisp linens"],
  },
];

export const HOTEL_AMENITIES = [
  {
    id: "wifi",
    title: "Seamless connection",
    description: "Complimentary high-speed Wi-Fi",
    detail:
      "Stay effortlessly connected across every guest suite, quiet lounge corner, and sunlit terrace.",
    icon: "wifi" as const,
  },
  {
    id: "dining",
    title: "A taste of the local",
    description: "Fresh flavours at our restaurant",
    detail:
      "Seasonal plates and morning coffee prepared with care in a calm, unhurried dining atmosphere.",
    icon: "utensils" as const,
  },
  {
    id: "pool",
    title: "A refreshing escape",
    description: "Relax by our outdoor pool",
    detail:
      "Step into our courtyard pool framed by warm limestone, soft loungers, and greenery.",
    icon: "waves" as const,
  },
  {
    id: "room-service",
    title: "Comfort, delivered",
    description: "Thoughtful in-room dining",
    detail:
      "Enjoy quiet breakfasts, light fare, or evening refreshments without leaving your room.",
    icon: "bell" as const,
  },
  {
    id: "parking",
    title: "Arrive with ease",
    description: "Convenient on-site parking",
    detail:
      "Simple arrival and departure with dedicated on-site parking close to the reception lobby.",
    icon: "car" as const,
  },
  {
    id: "reception",
    title: "Always here for you",
    description: "Welcoming reception, 24/7",
    detail:
      "Attentive front-desk hospitality ready to assist with check-ins, local tips, and special requests.",
    icon: "clock" as const,
  },
] as const;

export const HOSPITALITY_PILLARS = [
  {
    eyebrow: "QUIET CRAFT",
    title: "Spaces built to slow down",
    description:
      "Natural limestone, soft oak, and layered linens create rooms that feel restorative from the very first moment.",
  },
  {
    eyebrow: "ATTENTIVE SERVICE",
    title: "Warmth without intrusion",
    description:
      "Our reception and hospitality team focus on timely, genuine care—never scripted, always ready when you need us.",
  },
  {
    eyebrow: "SEAMLESS STAYS",
    title: "Effortless from booking to checkout",
    description:
      "Browse live room availability, reserve your dates, and manage upcoming stays through one calm experience.",
  },
] as const;

export function getRoomFallbackImage(category: RoomCategory): string {
  switch (category) {
    case "SINGLE":
      return PUBLIC_IMAGES.singleRoom;
    case "DOUBLE":
    case "DELUXE":
      return PUBLIC_IMAGES.doubleRoom;
    case "SUITE":
      return PUBLIC_IMAGES.welcomeLobby;
  }
}
