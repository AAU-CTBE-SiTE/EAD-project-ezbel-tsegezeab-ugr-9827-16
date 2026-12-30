"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { env } from "@/lib/env";

export interface RoomImageProps extends Omit<ImageProps, "src" | "onError"> {
  src?: string | null;
  fallbackSrc: string;
}

export function resolveRoomImageSrc(src?: string | null): string {
  const trimmed = src?.trim() || "";
  if (!trimmed) return "";
  if (trimmed.startsWith("/api/")) {
    return `${env.apiBaseUrl}${trimmed}`;
  }
  return trimmed;
}

/**
 * Renders a room photograph and falls back to a local category image if the
 * remote URL is missing or fails to load.
 */
export function RoomImage({
  src,
  fallbackSrc,
  alt,
  ...props
}: RoomImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = resolveRoomImageSrc(src);
  const resolvedSrc =
    normalizedSrc && failedSrc !== normalizedSrc ? normalizedSrc : fallbackSrc;

  return (
    <Image
      {...props}
      src={resolvedSrc}
      alt={alt}
      onError={() => {
        if (normalizedSrc && resolvedSrc === normalizedSrc) {
          setFailedSrc(normalizedSrc);
        }
      }}
    />
  );
}
