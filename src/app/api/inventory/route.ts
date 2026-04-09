// GET /api/inventory — List inventory logs
// POST /api/inventory — Create a manual inventory adjustment
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createInventoryLogSchema } from "@/lib/validations";
import {
  successResponse,
  errorResponse,
  parsePagination,
  buildPagination,
} from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { BookStatus, InventoryAction } from "@/lib/prisma-types";
import { APP_CONFIG } from "@/lib/constants";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip } = parsePagination(searchParams);

    const where: Prisma.InventoryLogWhereInput = {};

    const bookId = searchParams.get("bookId");
    if (bookId) where.bookId = bookId;

    const action = searchParams.get("action") as InventoryAction | null;
    if (
      action &&
      ["ADDED", "REMOVED", "DAMAGED", "LOST", "ADJUSTED", "PURCHASE_RECEIVED"].includes(action)
    ) {
      where.action = action;
    }

    // Date range filter
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [logs, total] = await Promise.all([
      prisma.inventoryLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        include: {
          book: {
            select: { id: true, title: true, isbn: true, author: true },
          },
          performedBy: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.inventoryLog.count({ where }),
    ]);

    return successResponse(
      logs,
      undefined,
      200,
      buildPagination(page, pageSize, total)
    );
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("List inventory error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();

    const body = await req.json();
    const parsed = createInventoryLogSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const { bookId, action, quantityChange, reason } = parsed.data;

    const book = await prisma.book.findUnique({ where: { id: bookId } });
    if (!book) return errorResponse("Book not found", 404);

    // Calculate new stocks
    const newAvailableStock = book.availableStock + quantityChange;
    const newTotalStock =
      action === "LOST"
        ? book.totalStock + quantityChange // quantityChange is negative for lost
        : action === "ADDED"
        ? book.totalStock + quantityChange
        : book.totalStock;

    if (newAvailableStock < 0) {
      return errorResponse("Available stock cannot go below zero", 400);
    }

    // Determine new status
    let status: BookStatus = "AVAILABLE";
    if (newAvailableStock === 0) status = "OUT_OF_STOCK";
    else if (newAvailableStock <= APP_CONFIG.LOW_STOCK_THRESHOLD)
      status = "LOW_STOCK";

    const result = await prisma.$transaction(async (tx) => {
      const log = await tx.inventoryLog.create({
        data: {
          bookId,
          action,
          quantityChange,
          previousStock: book.availableStock,
          newStock: newAvailableStock,
          reason,
          performedById: admin.id,
        },
        include: {
          book: { select: { id: true, title: true, isbn: true } },
        },
      });

      await tx.book.update({
        where: { id: bookId },
        data: {
          availableStock: newAvailableStock,
          totalStock: newTotalStock,
          status,
        },
      });

      return log;
    });

    return successResponse(result, "Inventory adjusted successfully", 201);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Inventory adjustment error:", error);
    return errorResponse("Internal server error", 500);
  }
}
