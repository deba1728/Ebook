// Zod validation schemas for all entities
import { z } from "zod";

// ============================================
// AUTH
// ============================================

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  role: z.enum(["ADMIN", "STUDENT"]).default("STUDENT"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ============================================
// BOOKS
// ============================================

export const createBookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  author: z.string().min(1, "Author is required"),
  isbn: z.string().min(1, "ISBN is required"),
  categoryId: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  coverImageUrl: z.string().url().optional().nullable(),
  publisher: z.string().optional().nullable(),
  publicationYear: z.number().int().min(1000).max(2100).optional().nullable(),
  totalStock: z.number().int().min(0).default(0),
  availableStock: z.number().int().min(0).default(0),
  location: z.string().optional().nullable(),
});

export const updateBookSchema = createBookSchema.partial();

// ============================================
// CATEGORIES
// ============================================

export const createCategorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must be lowercase with hyphens"),
  description: z.string().optional().nullable(),
});

export const updateCategorySchema = createCategorySchema.partial();

// ============================================
// MEMBERS (Users)
// ============================================

export const createMemberSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().optional().nullable(),
  borrowingLimit: z.number().int().min(1).max(20).default(5),
});

export const updateMemberSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional().nullable(),
  borrowingLimit: z.number().int().min(1).max(20).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "INACTIVE"]).optional(),
});

// ============================================
// TRANSACTIONS
// ============================================

export const issueBookSchema = z.object({
  userId: z.string().min(1, "Member is required"),
  bookId: z.string().min(1, "Book is required"),
  dueDate: z.string().datetime().optional(), // ISO date string; defaults to now + DEFAULT_LOAN_DAYS
  notes: z.string().optional().nullable(),
});

export const returnBookSchema = z.object({
  transactionId: z.string().min(1, "Transaction ID is required"),
  notes: z.string().optional().nullable(),
  condition: z.enum(["GOOD", "DAMAGED", "LOST"]).default("GOOD"),
});

export const renewBookSchema = z.object({
  transactionId: z.string().min(1, "Transaction ID is required"),
});

// ============================================
// FINES
// ============================================

export const updateFineSchema = z.object({
  status: z.enum(["PAID", "WAIVED"]),
});

// ============================================
// SUPPLIERS
// ============================================

export const createSupplierSchema = z.object({
  name: z.string().min(1, "Supplier name is required"),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  contactPerson: z.string().optional().nullable(),
});

export const updateSupplierSchema = createSupplierSchema.partial().extend({
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

// ============================================
// PURCHASE ORDERS
// ============================================

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().min(1, "Supplier is required"),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        bookId: z.string().min(1, "Book is required"),
        quantity: z.number().int().min(1, "Quantity must be at least 1"),
        unitPrice: z.number().min(0, "Unit price must be non-negative"),
      })
    )
    .min(1, "At least one item is required"),
});

export const updatePurchaseOrderSchema = z.object({
  status: z.enum(["DRAFT", "ORDERED", "RECEIVED", "CANCELLED"]).optional(),
  notes: z.string().optional().nullable(),
});

// ============================================
// INVENTORY
// ============================================

export const createInventoryLogSchema = z.object({
  bookId: z.string().min(1, "Book is required"),
  action: z.enum(["ADDED", "REMOVED", "DAMAGED", "LOST", "ADJUSTED"]),
  quantityChange: z.number().int("Quantity must be an integer"),
  reason: z.string().optional().nullable(),
});

// ============================================
// REPORTS
// ============================================

export const reportQuerySchema = z.object({
  type: z.enum(["issued", "overdue", "inventory", "purchases", "fines"]),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});
