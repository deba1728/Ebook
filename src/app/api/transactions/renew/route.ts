// POST /api/transactions/renew — Renew (extend) a book loan
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { renewBookSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await req.json();
    const parsed = renewBookSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const { transactionId } = parsed.data;

    // Find the transaction
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        book: { select: { id: true, title: true } },
      },
    });

    if (!transaction) return errorResponse("Transaction not found", 404);

    // Verify ownership (students can only renew their own)
    if (user.role === "STUDENT" && transaction.userId !== user.id) {
      return errorResponse("You can only renew your own borrowings", 403);
    }

    // Must be an active transaction
    if (transaction.status !== "ACTIVE") {
      return errorResponse("Only active transactions can be renewed", 400);
    }

    // Check if already overdue
    if (new Date() > transaction.dueDate) {
      return errorResponse(
        "Cannot renew an overdue book. Please return it first.",
        400
      );
    }

    // Count existing renewals for this book+user pair
    const renewalCount = await prisma.transaction.count({
      where: {
        userId: transaction.userId,
        bookId: transaction.bookId,
        type: "RENEWAL",
      },
    });

    if (renewalCount >= APP_CONFIG.MAX_RENEWALS) {
      return errorResponse(
        `Maximum renewals (${APP_CONFIG.MAX_RENEWALS}) reached for this book`,
        400
      );
    }

    // Extend due date by DEFAULT_LOAN_DAYS from current due date
    const newDueDate = new Date(
      transaction.dueDate.getTime() +
        APP_CONFIG.DEFAULT_LOAN_DAYS * 24 * 60 * 60 * 1000
    );

    const result = await prisma.$transaction(async (tx) => {
      // Update original transaction due date
      await tx.transaction.update({
        where: { id: transactionId },
        data: { dueDate: newDueDate },
      });

      // Create a RENEWAL transaction record for audit
      const renewal = await tx.transaction.create({
        data: {
          userId: transaction.userId,
          bookId: transaction.bookId,
          type: "RENEWAL",
          issueDate: new Date(),
          dueDate: newDueDate,
          status: "ACTIVE",
          issuedById: (user.role === "ADMIN" || user.role === "LIBRARIAN") ? user.id : null,
          notes: `Renewal ${renewalCount + 1} of ${APP_CONFIG.MAX_RENEWALS}`,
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

      return renewal;
    });

    return successResponse(
      result,
      `Book renewed successfully. New due date: ${newDueDate.toISOString().slice(0, 10)}`
    );
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
    }
    console.error("Renew book error:", error);
    return errorResponse("Internal server error", 500);
  }
}
