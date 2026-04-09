// Application constants — fine rates, limits, and configuration
export const APP_CONFIG = {
  // Fine calculation
  FINE_RATE_PER_DAY: parseFloat(process.env.FINE_RATE_PER_DAY || "5"),
  FINE_GRACE_PERIOD_DAYS: 1,

  // Borrowing
  MAX_BORROWING_LIMIT: parseInt(process.env.MAX_BORROWING_LIMIT || "5", 10),
  DEFAULT_LOAN_DAYS: parseInt(process.env.DEFAULT_LOAN_DAYS || "14", 10),
  MAX_RENEWALS: 2,

  // Pagination
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,

  // Stock thresholds
  LOW_STOCK_THRESHOLD: 3,
} as const;

// Standard API response shape
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
