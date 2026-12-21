"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export interface PaginationProps {
  page: number; // 0-indexed to match Spring Data Pageable
  totalPages: number;
  totalElements?: number;
  pageSize?: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  pageSize,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 0) return null;

  const currentPage = Math.max(0, Math.min(page, totalPages - 1));
  const startItem =
    totalElements !== undefined && pageSize !== undefined && totalElements > 0
      ? currentPage * pageSize + 1
      : null;
  const endItem =
    totalElements !== undefined && pageSize !== undefined
      ? Math.min(totalElements, (currentPage + 1) * pageSize)
      : null;

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row",
        className
      )}
    >
      <p className="text-xs text-muted">
        {startItem !== null && endItem !== null && totalElements !== undefined ? (
          <>
            Showing <span className="font-medium text-foreground">{startItem}</span>
            –<span className="font-medium text-foreground">{endItem}</span> of{" "}
            <span className="font-medium text-foreground">{totalElements}</span>{" "}
            results
          </>
        ) : (
          <>
            Page{" "}
            <span className="font-medium text-foreground">
              {currentPage + 1}
            </span>{" "}
            of <span className="font-medium text-foreground">{totalPages}</span>
          </>
        )}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 0}
          leftIcon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
        >
          Previous
        </Button>
        <span className="px-2 text-xs font-medium text-foreground">
          {currentPage + 1} / {totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages - 1}
          rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
