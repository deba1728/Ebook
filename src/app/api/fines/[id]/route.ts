// PUT /api/fines/[id] — Update fine status (pay or waive) (admin only)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateFineSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const body = await req.json();
    const parsed = updateFineSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const fine = await prisma.fine.findUnique({ where: { id } });
    if (!fine) return errorResponse("Fine not found", 404);

    if (fine.status !== "UNPAID") {
      return errorResponse(`Fine is already ${fine.status.toLowerCase()}`, 400);
    }

    const updated = await prisma.fine.update({
      where: { id },
      data: {
        status: parsed.data.status,
        paidAt: parsed.data.status === "PAID" ? new Date() : null,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, membershipId: true },
        },
        transaction: {
          select: {
            book: { select: { title: true } },
          },
        },
      },
    });

    // Notify the user
    await prisma.notification.create({
      data: {
        userId: fine.userId,
        title: `Fine ${parsed.data.status === "PAID" ? "Paid" : "Waived"}`,
        message: `Your fine of ₹${fine.amount} has been ${parsed.data.status.toLowerCase()}.`,
        type: "FINE",
        link: "/student/fines",
      },
    });

    return successResponse(
      updated,
      `Fine ${parsed.data.status.toLowerCase()} successfully`
    );
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Update fine error:", error);
    return errorResponse("Internal server error", 500);
  }
}
