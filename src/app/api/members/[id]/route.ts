// GET /api/members/[id] — Get member details (admin only)
// PUT /api/members/[id] — Update a member (admin only)
// DELETE /api/members/[id] — Deactivate a member (admin only)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateMemberSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const member = await prisma.user.findUnique({
      where: { id, role: "STUDENT" },
      select: {
        id: true,
        name: true,
        email: true,
        membershipId: true,
        phone: true,
        borrowingLimit: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        transactions: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            type: true,
            status: true,
            issueDate: true,
            dueDate: true,
            returnDate: true,
            book: {
              select: { id: true, title: true, author: true, isbn: true },
            },
          },
        },
        fines: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            amount: true,
            reason: true,
            status: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            transactions: { where: { status: "ACTIVE" } },
            fines: { where: { status: "UNPAID" } },
          },
        },
      },
    });

    if (!member) {
      return errorResponse("Member not found", 404);
    }

    return successResponse(member);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Get member error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const body = await req.json();
    const parsed = updateMemberSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id, role: "STUDENT" },
    });
    if (!existing) {
      return errorResponse("Member not found", 404);
    }

    // Check email uniqueness if changing
    if (parsed.data.email && parsed.data.email !== existing.email) {
      const duplicate = await prisma.user.findUnique({
        where: { email: parsed.data.email },
      });
      if (duplicate) {
        return errorResponse("Email is already in use", 409);
      }
    }

    const member = await prisma.user.update({
      where: { id },
      data: parsed.data,
      select: {
        id: true,
        name: true,
        email: true,
        membershipId: true,
        phone: true,
        borrowingLimit: true,
        status: true,
        updatedAt: true,
      },
    });

    return successResponse(member, "Member updated successfully");
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Update member error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const member = await prisma.user.findUnique({
      where: { id, role: "STUDENT" },
      include: {
        _count: {
          select: { transactions: { where: { status: "ACTIVE" } } },
        },
      },
    });

    if (!member) {
      return errorResponse("Member not found", 404);
    }

    if (member._count.transactions > 0) {
      return errorResponse(
        "Cannot deactivate member with active borrowings. Return all books first.",
        409
      );
    }

    // Soft delete — set to INACTIVE
    await prisma.user.update({
      where: { id },
      data: { status: "INACTIVE" },
    });

    return successResponse(null, "Member deactivated successfully");
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Delete member error:", error);
    return errorResponse("Internal server error", 500);
  }
}
