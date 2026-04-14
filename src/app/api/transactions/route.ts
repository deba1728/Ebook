// GET /api/transactions — List all transactions (admin) or own transactions (student)
export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import {
  successResponse,
  errorResponse,
  parsePagination,
  buildPagination,
} from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { TransactionStatus, TransactionType } from "@/lib/prisma-types";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip } = parsePagination(searchParams);

    const where: Prisma.TransactionWhereInput = {};

    // Students can only see their own transactions
    if (user.role === "STUDENT") {
      where.userId = user.id;
    }

    // Filter by specific user (admin)
    const userId = searchParams.get("userId");
    if (userId && (user.role === "ADMIN" || user.role === "LIBRARIAN")) {
      where.userId = userId;
    }

    // Filter by book
    const bookId = searchParams.get("bookId");
    if (bookId) {
      where.bookId = bookId;
    }

    // Filter by status
    const status = searchParams.get("status") as TransactionStatus | null;
    if (
      status &&
      ["ACTIVE", "RETURNED", "OVERDUE", "LOST"].includes(status)
    ) {
      where.status = status;
    }

    // Filter by type
    const type = searchParams.get("type") as TransactionType | null;
    if (type && ["ISSUE", "RETURN", "RENEWAL"].includes(type)) {
      where.type = type;
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              membershipId: true,
            },
          },
          book: {
            select: { id: true, title: true, author: true, isbn: true },
          },
          issuedBy: {
            select: { id: true, name: true },
          },
          fine: {
            select: { id: true, amount: true, status: true, reason: true },
          },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    return successResponse(
      transactions,
      undefined,
      200,
      buildPagination(page, pageSize, total)
    );
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return errorResponse("Unauthorized", 401);
    }
    console.error("List transactions error:", error);
    return errorResponse("Internal server error", 500);
  }
}
