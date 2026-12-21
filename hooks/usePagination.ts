"use client";

import { useCallback, useState } from "react";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

export interface UsePaginationOptions {
  initialPage?: number;
  initialSize?: number;
}

export function usePagination(options: UsePaginationOptions = {}) {
  const { initialPage = 0, initialSize = DEFAULT_PAGE_SIZE } = options;
  const [page, setPage] = useState(initialPage);
  const [size, setSize] = useState(initialSize);

  const reset = useCallback(() => {
    setPage(0);
  }, []);

  const nextPage = useCallback(() => {
    setPage((prev) => prev + 1);
  }, []);

  const prevPage = useCallback(() => {
    setPage((prev) => Math.max(0, prev - 1));
  }, []);

  const updateSize = useCallback((nextSize: number) => {
    setSize(nextSize);
    setPage(0);
  }, []);

  return {
    page,
    size,
    setPage,
    setSize: updateSize,
    reset,
    nextPage,
    prevPage,
  };
}
