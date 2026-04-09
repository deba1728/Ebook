// GET /api/reports?type=issued|overdue|inventory|purchases|fines — Generate reports
export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    if (!type) {
      return errorResponse("Report type is required (issued, overdue, inventory, purchases, fines)", 400);
    }

    switch (type) {
      case "issued":
        return await getIssuedBooksReport();
      case "overdue":
        return await getOverdueReport();
      case "inventory":
        return await getInventoryReport();
      case "purchases":
        return await getPurchaseReport(searchParams);
      case "fines":
        return await getFinesReport();
      default:
        return errorResponse("Invalid report type", 400);
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Report error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// Currently issued books
async function getIssuedBooksReport() {
  const issuedBooks = await prisma.transaction.findMany({
    where: { status: { in: ["ACTIVE", "OVERDUE"] } },
    orderBy: { dueDate: "asc" },
    include: {
      user: {
        select: { id: true, name: true, email: true, membershipId: true },
      },
      book: {
        select: { id: true, title: true, author: true, isbn: true },
      },
      issuedBy: { select: { name: true } },
    },
  });

  const summary = {
    totalIssued: issuedBooks.length,
    activeCount: issuedBooks.filter((t) => t.status === "ACTIVE").length,
    overdueCount: issuedBooks.filter((t) => t.status === "OVERDUE").length,
  };

  return successResponse({ transactions: issuedBooks, summary });
}

// Overdue books
async function getOverdueReport() {
  const now = new Date();

  const overdue = await prisma.transaction.findMany({
    where: {
      status: { in: ["ACTIVE", "OVERDUE"] },
      dueDate: { lt: now },
    },
    orderBy: { dueDate: "asc" },
    include: {
      user: {
        select: { id: true, name: true, email: true, membershipId: true, phone: true },
      },
      book: {
        select: { id: true, title: true, author: true, isbn: true },
      },
      fine: { select: { id: true, amount: true, status: true } },
    },
  });

  // Add calculated overdue days
  const enriched = overdue.map((t) => ({
    ...t,
    overdueDays: Math.floor(
      (now.getTime() - t.dueDate.getTime()) / (1000 * 60 * 60 * 24)
    ),
  }));

  return successResponse({
    transactions: enriched,
    summary: {
      totalOverdue: enriched.length,
      avgOverdueDays:
        enriched.length > 0
          ? Math.round(
              enriched.reduce((sum, t) => sum + t.overdueDays, 0) /
                enriched.length
            )
          : 0,
    },
  });
}

// Inventory / stock summary
async function getInventoryReport() {
  const [totalBooks, statusCounts, categories, lowStockBooks] =
    await Promise.all([
      prisma.book.aggregate({
        _sum: { totalStock: true, availableStock: true },
        _count: true,
      }),
      prisma.book.groupBy({
        by: ["status"],
        _count: true,
      }),
      prisma.category.findMany({
        include: {
          _count: { select: { books: true } },
          books: {
            select: { totalStock: true, availableStock: true },
          },
        },
      }),
      prisma.book.findMany({
        where: { status: { in: ["LOW_STOCK", "OUT_OF_STOCK"] } },
        select: {
          id: true,
          title: true,
          isbn: true,
          totalStock: true,
          availableStock: true,
          status: true,
          category: { select: { name: true } },
        },
        orderBy: { availableStock: "asc" },
      }),
    ]);

  const categoryBreakdown = categories.map((cat) => ({
    category: cat.name,
    bookCount: cat._count.books,
    totalStock: cat.books.reduce((sum, b) => sum + b.totalStock, 0),
    availableStock: cat.books.reduce((sum, b) => sum + b.availableStock, 0),
  }));

  return successResponse({
    summary: {
      totalTitles: totalBooks._count,
      totalCopies: totalBooks._sum.totalStock || 0,
      availableCopies: totalBooks._sum.availableStock || 0,
      issuedCopies:
        (totalBooks._sum.totalStock || 0) -
        (totalBooks._sum.availableStock || 0),
    },
    statusBreakdown: statusCounts,
    categoryBreakdown,
    lowStockBooks,
  });
}

// Purchase history
async function getPurchaseReport(searchParams: URLSearchParams) {
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const where: Record<string, unknown> = {};
  if (startDate || endDate) {
    where.orderDate = {} as Record<string, Date>;
    if (startDate) (where.orderDate as Record<string, Date>).gte = new Date(startDate);
    if (endDate) (where.orderDate as Record<string, Date>).lte = new Date(endDate);
  }

  const [orders, totals] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where,
      orderBy: { orderDate: "desc" },
      include: {
        supplier: { select: { id: true, name: true } },
        items: {
          include: {
            book: { select: { title: true, isbn: true } },
          },
        },
      },
    }),
    prisma.purchaseOrder.aggregate({
      where,
      _sum: { totalAmount: true },
      _count: true,
    }),
  ]);

  const statusBreakdown = await prisma.purchaseOrder.groupBy({
    by: ["status"],
    where,
    _count: true,
    _sum: { totalAmount: true },
  });

  return successResponse({
    orders,
    summary: {
      totalOrders: totals._count,
      totalSpent: totals._sum.totalAmount || 0,
      statusBreakdown,
    },
  });
}

// Fines summary
async function getFinesReport() {
  const [totals, statusBreakdown, topDefaulters] = await Promise.all([
    prisma.fine.aggregate({
      _sum: { amount: true },
      _count: true,
    }),
    prisma.fine.groupBy({
      by: ["status"],
      _count: true,
      _sum: { amount: true },
    }),
    prisma.fine.groupBy({
      by: ["userId"],
      where: { status: "UNPAID" },
      _sum: { amount: true },
      _count: true,
      orderBy: { _sum: { amount: "desc" } },
      take: 10,
    }),
  ]);

  // Enrich top defaulters with user info
  const userIds = topDefaulters.map((d) => d.userId);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true, email: true, membershipId: true },
  });

  const enrichedDefaulters = topDefaulters.map((d) => ({
    ...d,
    user: users.find((u) => u.id === d.userId),
  }));

  return successResponse({
    summary: {
      totalFines: totals._count,
      totalAmount: totals._sum.amount || 0,
      statusBreakdown,
    },
    topDefaulters: enrichedDefaulters,
  });
}
