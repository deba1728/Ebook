// src/lib/prisma-types.ts
// Replacement for Prisma generated Enums which are not supported in SQLite

export type UserRole = "ADMIN" | "STUDENT" | "LIBRARIAN" | "PROVIDER";
export const UserRole = {
  ADMIN: "ADMIN" as UserRole,
  STUDENT: "STUDENT" as UserRole,
  LIBRARIAN: "LIBRARIAN" as UserRole,
  PROVIDER: "PROVIDER" as UserRole,
};

export type UserStatus = "ACTIVE" | "SUSPENDED" | "INACTIVE";
export const UserStatus = {
  ACTIVE: "ACTIVE" as UserStatus,
  SUSPENDED: "SUSPENDED" as UserStatus,
  INACTIVE: "INACTIVE" as UserStatus,
};

export type BookStatus = "AVAILABLE" | "LOW_STOCK" | "OUT_OF_STOCK";
export const BookStatus = {
  AVAILABLE: "AVAILABLE" as BookStatus,
  LOW_STOCK: "LOW_STOCK" as BookStatus,
  OUT_OF_STOCK: "OUT_OF_STOCK" as BookStatus,
};

export type TransactionType = "ISSUE" | "RETURN" | "RENEWAL";
export const TransactionType = {
  ISSUE: "ISSUE" as TransactionType,
  RETURN: "RETURN" as TransactionType,
  RENEWAL: "RENEWAL" as TransactionType,
};

export type TransactionStatus = "ACTIVE" | "RETURNED" | "OVERDUE" | "LOST";
export const TransactionStatus = {
  ACTIVE: "ACTIVE" as TransactionStatus,
  RETURNED: "RETURNED" as TransactionStatus,
  OVERDUE: "OVERDUE" as TransactionStatus,
  LOST: "LOST" as TransactionStatus,
};

export type FineReason = "OVERDUE" | "LOST" | "DAMAGED";
export const FineReason = {
  OVERDUE: "OVERDUE" as FineReason,
  LOST: "LOST" as FineReason,
  DAMAGED: "DAMAGED" as FineReason,
};

export type FineStatus = "UNPAID" | "PAID" | "WAIVED";
export const FineStatus = {
  UNPAID: "UNPAID" as FineStatus,
  PAID: "PAID" as FineStatus,
  WAIVED: "WAIVED" as FineStatus,
};

export type SupplierStatus = "ACTIVE" | "INACTIVE";
export const SupplierStatus = {
  ACTIVE: "ACTIVE" as SupplierStatus,
  INACTIVE: "INACTIVE" as SupplierStatus,
};

export type OrderStatus = "DRAFT" | "ORDERED" | "RECEIVED" | "CANCELLED";
export const OrderStatus = {
  DRAFT: "DRAFT" as OrderStatus,
  ORDERED: "ORDERED" as OrderStatus,
  RECEIVED: "RECEIVED" as OrderStatus,
  CANCELLED: "CANCELLED" as OrderStatus,
};

export type InventoryAction = "ADDED" | "REMOVED" | "DAMAGED" | "LOST" | "ADJUSTED" | "PURCHASE_RECEIVED";
export const InventoryAction = {
  ADDED: "ADDED" as InventoryAction,
  REMOVED: "REMOVED" as InventoryAction,
  DAMAGED: "DAMAGED" as InventoryAction,
  LOST: "LOST" as InventoryAction,
  ADJUSTED: "ADJUSTED" as InventoryAction,
  PURCHASE_RECEIVED: "PURCHASE_RECEIVED" as InventoryAction,
};

export type NotificationType = "DUE_REMINDER" | "OVERDUE" | "FINE" | "SYSTEM" | "BOOK_AVAILABLE";
export const NotificationType = {
  DUE_REMINDER: "DUE_REMINDER" as NotificationType,
  OVERDUE: "OVERDUE" as NotificationType,
  FINE: "FINE" as NotificationType,
  SYSTEM: "SYSTEM" as NotificationType,
  BOOK_AVAILABLE: "BOOK_AVAILABLE" as NotificationType,
};
