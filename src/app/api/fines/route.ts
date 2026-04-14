// GET /api/fines — List fines (admin: all, student: own)
// GET /api/fines — List fines (paginated, filterable)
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
import { FineStatus } from "@/lib/prisma-types";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip } = parsePagination(searchParams);

    const where: Prisma.FineWhereInput = {};

    // Students see only their own fines
    if (user.role === "STUDENT") {
      where.userId = user.id;
    }

    // Admin: filter by user
    const userId = searchParams.get("userId");
    if (userId && (user.role === "ADMIN" || user.role === "LIBRARIAN")) {
      where.userId = userId;
    }

    // Filter by status
    const status = searchParams.get("status") as FineStatus | null;
    if (status && ["UNPAID", "PAID", "WAIVED"].includes(status)) {
      where.status = status;
    }

    const [fines, total] = await Promise.all([
      prisma.fine.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        include: {
          user: {
            select: { id: true, name: true, email: true, membershipId: true },
          },
          transaction: {
            select: {
              id: true,
              issueDate: true,
              dueDate: true,
              returnDate: true,
              book: {
                select: { id: true, title: true, author: true, isbn: true },
              },
            },
          },
        },
      }),
      prisma.fine.count({ where }),
    ]);

    // Calculate totals
    const totals = await prisma.fine.aggregate({
      where: user.role === "STUDENT" ? { userId: user.id } : {},
      _sum: { amount: true },
    });

    const unpaidTotal = await prisma.fine.aggregate({
      where: {
        ...(user.role === "STUDENT" ? { userId: user.id } : {}),
        status: "UNPAID",
      },
      _sum: { amount: true },
    });

    return successResponse(
      {
        fines,
        summary: {
          totalFines: totals._sum.amount || 0,
          unpaidFines: unpaidTotal._sum.amount || 0,
        },
      },
      undefined,
      200,
      buildPagination(page, pageSize, total)
    );
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return errorResponse("Unauthorized", 401);
    }
    console.error("List fines error:", error);
    return errorResponse("Internal server error", 500);
  }
}
