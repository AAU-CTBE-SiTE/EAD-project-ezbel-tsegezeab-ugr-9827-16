"use client";

import { formatCurrency, formatDate } from "@/lib/utils";
import type { RevenueTrendPointDto } from "@/types";

export interface RevenueTrendChartProps {
  points: RevenueTrendPointDto[];
  currency: string;
}

/**
 * Lightweight responsive SVG line/area chart rendered strictly from real backend data.
 * Zero external charting libraries and zero fabricated fallback data points.
 */
export function RevenueTrendChart({
  points,
  currency,
}: RevenueTrendChartProps) {
  if (points.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-border bg-background/50 px-4 text-center text-xs text-muted">
        No revenue trend data returned for the selected date range.
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padX = 44;
  const padY = 24;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const maxRevenue = Math.max(...points.map((p) => p.revenue), 1);
  const stepX = points.length > 1 ? chartW / (points.length - 1) : 0;

  const coords = points.map((point, index) => {
    const x = points.length > 1 ? padX + index * stepX : width / 2;
    const y = padY + chartH - (point.revenue / maxRevenue) * chartH;
    return { x, y, point };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${(
          padY + chartH
        ).toFixed(1)} L ${coords[0]!.x.toFixed(1)} ${(padY + chartH).toFixed(
          1
        )} Z`
      : "";

  const yTicks = [0, 0.5, 1];
  const labelIndices =
    coords.length <= 6
      ? coords.map((_, i) => i)
      : [0, Math.floor((coords.length - 1) / 2), coords.length - 1];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full min-w-[340px]"
        role="img"
        aria-label={`Revenue trend across ${points.length} data points from ${points[0]!.date} to ${points[points.length - 1]!.date}`}
      >
        <defs>
          <linearGradient id="stayeaseRevenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#183d30" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#183d30" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((ratio) => {
          const y = padY + chartH - ratio * chartH;
          const value = maxRevenue * ratio;
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#e5e0d8"
                strokeDasharray={ratio === 0 ? undefined : "4 4"}
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#636864"
              >
                {formatCurrency(Math.round(value), currency)}
              </text>
            </g>
          );
        })}

        {areaPath ? (
          <path d={areaPath} fill="url(#stayeaseRevenueFill)" />
        ) : null}

        {coords.length > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke="#183d30"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {coords.map((c) => (
          <g key={c.point.date}>
            <circle
              cx={c.x}
              cy={c.y}
              r="4"
              fill="#ffffff"
              stroke="#183d30"
              strokeWidth="2"
            >
              <title>
                {`${c.point.date}: ${formatCurrency(
                  c.point.revenue,
                  currency
                )} (${c.point.bookingsCount} bookings)`}
              </title>
            </circle>
          </g>
        ))}

        {labelIndices.map((idx) => {
          const c = coords[idx];
          if (!c) return null;
          return (
            <text
              key={`label-${c.point.date}`}
              x={c.x}
              y={height - 4}
              textAnchor="middle"
              fontSize="10"
              fill="#636864"
            >
              {formatDate(c.point.date, { month: "short", day: "numeric" })}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
