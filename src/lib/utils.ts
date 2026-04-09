// Utility functions
import { NextResponse } from "next/server";
import { type ApiResponse } from "./constants";

/**
 * Create a standard success JSON response.
 */
export function successResponse<T>(
  data: T,
  message?: string,
  status = 200,
  pagination?: ApiResponse["pagination"]
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    { success: true, data, message, pagination },
    { status }
  );
}

/**
 * Create a standard error JSON response.
 */
export function errorResponse(
  error: string,
  status = 400
): NextResponse<ApiResponse> {
  return NextResponse.json({ success: false, error }, { status });
}

/**
 * Parse pagination parameters from URL search params.
 */
export function parsePagination(searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(searchParams.get("pageSize") || "10", 10))
  );
  const skip = (page - 1) * pageSize;
  return { page, pageSize, skip };
}

/**
 * Build pagination metadata for API responses.
 */
export function buildPagination(
  page: number,
  pageSize: number,
  total: number
): ApiResponse["pagination"] {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * Calculate overdue days between due date and a reference date.
 */
export function calculateOverdueDays(
  dueDate: Date,
  referenceDate: Date = new Date()
): number {
  const diff = referenceDate.getTime() - dueDate.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

/**
 * Calculate fine amount based on overdue days.
 */
export function calculateFineAmount(
  overdueDays: number,
  ratePerDay: number,
  gracePeriodDays: number = 1
): number {
  const chargeableDays = Math.max(0, overdueDays - gracePeriodDays);
  return chargeableDays * ratePerDay;
}

/**
 * Generate a unique order number with prefix.
 */
export function generateOrderNumber(): string {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `PO-${datePart}-${randomPart}`;
}

/**
 * Generate a membership ID for a student.
 */
export function generateMembershipId(): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const randomPart = Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase();
  return `LIB-${year}-${randomPart}`;
}
