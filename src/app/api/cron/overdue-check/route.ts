// GET /api/cron/overdue-check — Daily cron job to check overdue books
// Protected by CRON_SECRET header
export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { successResponse, errorResponse, calculateFineAmount } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/constants";

export async function GET(req: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return errorResponse("Unauthorized", 401);
    }

    const now = new Date();

    // 1. Find all active transactions that are past due
    const overdueTransactions = await prisma.transaction.findMany({
      where: {
        status: "ACTIVE",
        dueDate: { lt: now },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: { select: { id: true, title: true } },
      },
    });

    let updatedCount = 0;
    let notificationCount = 0;

    for (const transaction of overdueTransactions) {
      // Mark as overdue
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: "OVERDUE" },
      });
      updatedCount++;

      // Calculate overdue days
      const overdueDays = Math.floor(
        (now.getTime() - transaction.dueDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      const fineAmount = calculateFineAmount(
        overdueDays,
        APP_CONFIG.FINE_RATE_PER_DAY,
        APP_CONFIG.FINE_GRACE_PERIOD_DAYS
      );

      // Send overdue notification
      await prisma.notification.create({
        data: {
          userId: transaction.userId,
          title: "Book Overdue!",
          message: `"${transaction.book.title}" is ${overdueDays} day(s) overdue. Current fine: ₹${fineAmount}. Please return it as soon as possible.`,
          type: "OVERDUE",
          link: "/student/history",
        },
      });
      notificationCount++;
    }

    // 2. Send due reminders (3 days and 1 day before due)
    const reminderDays = [3, 1];

    for (const days of reminderDays) {
      const targetDate = new Date(
        now.getTime() + days * 24 * 60 * 60 * 1000
      );
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

      const dueSoon = await prisma.transaction.findMany({
        where: {
          status: "ACTIVE",
          dueDate: { gte: startOfDay, lte: endOfDay },
        },
        include: {
          user: { select: { id: true, name: true } },
          book: { select: { title: true } },
        },
      });

      for (const transaction of dueSoon) {
        // Check if reminder already sent today
        const existing = await prisma.notification.findFirst({
          where: {
            userId: transaction.userId,
            type: "DUE_REMINDER",
            createdAt: { gte: new Date(now.setHours(0, 0, 0, 0)) },
          },
        });

        if (!existing) {
          await prisma.notification.create({
            data: {
              userId: transaction.userId,
              title: `Book Due in ${days} Day${days > 1 ? "s" : ""}`,
              message: `"${transaction.book.title}" is due on ${transaction.dueDate.toISOString().slice(0, 10)}. Please return it on time to avoid fines.`,
              type: "DUE_REMINDER",
              link: "/student/history",
            },
          });
          notificationCount++;
        }
      }
    }

    return successResponse(
      {
        overdueUpdated: updatedCount,
        notificationsSent: notificationCount,
        checkedAt: now.toISOString(),
      },
      "Overdue check completed"
    );
  } catch (error) {
    console.error("Cron overdue check error:", error);
    return errorResponse("Internal server error", 500);
  }
}
