// POST /api/transactions/issue — Issue a book to a member (admin only)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { issueBookSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();

    const body = await req.json();
    const parsed = issueBookSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const { userId, bookId, dueDate, notes } = parsed.data;

    // === VALIDATION CHECKS ===

    // 1. Validate member exists and is active
    const member = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            transactions: { where: { status: "ACTIVE" } },
            fines: { where: { status: "UNPAID" } },
          },
        },
      },
    });

    if (!member) return errorResponse("Member not found", 404);
    if (member.status !== "ACTIVE")
      return errorResponse("Member account is not active", 400);

    // 2. Check unpaid fines
    if (member._count.fines > 0) {
      return errorResponse(
        "Member has unpaid fines. Please clear fines before issuing new books.",
        400
      );
    }

    // 3. Check borrowing limit
    if (member._count.transactions >= member.borrowingLimit) {
      return errorResponse(
        `Member has reached the borrowing limit (${member.borrowingLimit} books)`,
        400
      );
    }

    // 4. Validate book exists and has stock
    const book = await prisma.book.findUnique({
      where: { id: bookId },
    });

    if (!book) return errorResponse("Book not found", 404);
    if (book.availableStock <= 0)
      return errorResponse("Book is out of stock", 400);

    // 5. Check if member already has this book issued
    const existingIssue = await prisma.transaction.findFirst({
      where: {
        userId,
        bookId,
        status: "ACTIVE",
      },
    });

    if (existingIssue) {
      return errorResponse("Member already has this book issued", 400);
    }

    // === ISSUE THE BOOK (atomic transaction) ===
    const issueDate = new Date();
    const computedDueDate = dueDate
      ? new Date(dueDate)
      : new Date(
          issueDate.getTime() +
            APP_CONFIG.DEFAULT_LOAN_DAYS * 24 * 60 * 60 * 1000
        );

    const result = await prisma.$transaction(async (tx) => {
      // Create transaction record
      const transaction = await tx.transaction.create({
        data: {
          userId,
          bookId,
          type: "ISSUE",
          issueDate,
          dueDate: computedDueDate,
          status: "ACTIVE",
          issuedById: admin.id,
          notes,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, membershipId: true },
          },
          book: {
            select: { id: true, title: true, author: true, isbn: true },
          },
        },
      });

      // Decrement available stock
      const updatedBook = await tx.book.update({
        where: { id: bookId },
        data: {
          availableStock: { decrement: 1 },
          status:
            book.availableStock - 1 === 0
              ? "OUT_OF_STOCK"
              : book.availableStock - 1 <= APP_CONFIG.LOW_STOCK_THRESHOLD
              ? "LOW_STOCK"
              : "AVAILABLE",
        },
      });

      // Create inventory log
      await tx.inventoryLog.create({
        data: {
          bookId,
          action: "REMOVED",
          quantityChange: -1,
          previousStock: book.availableStock,
          newStock: updatedBook.availableStock,
          reason: `Issued to ${member.name} (${member.membershipId})`,
          performedById: admin.id,
        },
      });

      return transaction;
    });

    return successResponse(result, "Book issued successfully", 201);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Issue book error:", error);
    return errorResponse("Internal server error", 500);
  }
}
