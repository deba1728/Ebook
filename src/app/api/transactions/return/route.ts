// POST /api/transactions/return — Return a book (admin only)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { returnBookSchema } from "@/lib/validations";
import {
  successResponse,
  errorResponse,
  calculateOverdueDays,
  calculateFineAmount,
} from "@/lib/utils";
import { APP_CONFIG } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();

    const body = await req.json();
    const parsed = returnBookSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const { transactionId, notes, condition } = parsed.data;

    // Find the active transaction
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        book: true,
        user: { select: { id: true, name: true, membershipId: true } },
      },
    });

    if (!transaction) return errorResponse("Transaction not found", 404);
    if (transaction.status !== "ACTIVE" && transaction.status !== "OVERDUE") {
      return errorResponse("This transaction is not active", 400);
    }

    const returnDate = new Date();
    const overdueDays = calculateOverdueDays(transaction.dueDate, returnDate);

    // Determine if a fine needs to be created
    let fineData = null;

    if (condition === "LOST") {
      // Lost book: flat fine (e.g., 10x the daily rate as replacement cost)
      fineData = {
        userId: transaction.userId,
        transactionId: transaction.id,
        amount: APP_CONFIG.FINE_RATE_PER_DAY * 50, // Configurable replacement cost
        reason: "LOST" as const,
      };
    } else if (condition === "DAMAGED") {
      // Damaged book: flat fine
      fineData = {
        userId: transaction.userId,
        transactionId: transaction.id,
        amount: APP_CONFIG.FINE_RATE_PER_DAY * 20,
        reason: "DAMAGED" as const,
      };
    } else if (overdueDays > APP_CONFIG.FINE_GRACE_PERIOD_DAYS) {
      // Overdue fine
      const fineAmount = calculateFineAmount(
        overdueDays,
        APP_CONFIG.FINE_RATE_PER_DAY,
        APP_CONFIG.FINE_GRACE_PERIOD_DAYS
      );
      if (fineAmount > 0) {
        fineData = {
          userId: transaction.userId,
          transactionId: transaction.id,
          amount: fineAmount,
          reason: "OVERDUE" as const,
        };
      }
    }

    // Execute return in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update the transaction
      const updatedTransaction = await tx.transaction.update({
        where: { id: transactionId },
        data: {
          status: condition === "LOST" ? "LOST" : "RETURNED",
          returnDate,
          notes: [transaction.notes, notes].filter(Boolean).join(" | "),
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

      // Create fine if applicable
      let fine = null;
      if (fineData) {
        fine = await tx.fine.create({
          data: fineData,
        });

        // Create notification for the fine
        await tx.notification.create({
          data: {
            userId: transaction.userId,
            title: `Fine Generated: ₹${fineData.amount}`,
            message: `A fine of ₹${fineData.amount} has been generated for ${
              fineData.reason === "OVERDUE"
                ? `returning "${transaction.book.title}" ${overdueDays} days late`
                : fineData.reason === "LOST"
                ? `lost book "${transaction.book.title}"`
                : `damaged book "${transaction.book.title}"`
            }.`,
            type: "FINE",
            link: "/student/fines",
          },
        });
      }

      // Increment stock (unless book is lost)
      if (condition !== "LOST") {
        const updatedBook = await tx.book.update({
          where: { id: transaction.bookId },
          data: {
            availableStock: { increment: 1 },
            status:
              transaction.book.availableStock + 1 > APP_CONFIG.LOW_STOCK_THRESHOLD
                ? "AVAILABLE"
                : "LOW_STOCK",
          },
        });

        await tx.inventoryLog.create({
          data: {
            bookId: transaction.bookId,
            action: condition === "DAMAGED" ? "DAMAGED" : "ADDED",
            quantityChange: 1,
            previousStock: transaction.book.availableStock,
            newStock: updatedBook.availableStock,
            reason: `Returned by ${transaction.user.name} (${transaction.user.membershipId})${
              condition === "DAMAGED" ? " — DAMAGED" : ""
            }`,
            performedById: admin.id,
          },
        });
      } else {
        // Lost book — decrease total stock
        await tx.book.update({
          where: { id: transaction.bookId },
          data: {
            totalStock: { decrement: 1 },
          },
        });

        await tx.inventoryLog.create({
          data: {
            bookId: transaction.bookId,
            action: "LOST",
            quantityChange: -1,
            previousStock: transaction.book.totalStock,
            newStock: transaction.book.totalStock - 1,
            reason: `Lost by ${transaction.user.name} (${transaction.user.membershipId})`,
            performedById: admin.id,
          },
        });
      }

      return { transaction: updatedTransaction, fine };
    });

    const message = result.fine
      ? `Book returned. Fine of ₹${result.fine.amount} generated (${result.fine.reason}).`
      : "Book returned successfully. No fines.";

    return successResponse(result, message);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Return book error:", error);
    return errorResponse("Internal server error", 500);
  }
}
