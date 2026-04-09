// GET /api/purchases/suppliers/[id] — Get supplier details
// PUT /api/purchases/suppliers/[id] — Update supplier
// DELETE /api/purchases/suppliers/[id] — Deactivate supplier
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateSupplierSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        purchaseOrders: {
          orderBy: { orderDate: "desc" },
          take: 10,
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
            status: true,
            orderDate: true,
          },
        },
        _count: { select: { purchaseOrders: true } },
      },
    });

    if (!supplier) return errorResponse("Supplier not found", 404);

    return successResponse(supplier);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Get supplier error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const body = await req.json();
    const parsed = updateSupplierSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing) return errorResponse("Supplier not found", 404);

    const supplier = await prisma.supplier.update({
      where: { id },
      data: parsed.data,
    });

    return successResponse(supplier, "Supplier updated successfully");
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Update supplier error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            purchaseOrders: {
              where: { status: { in: ["DRAFT", "ORDERED"] } },
            },
          },
        },
      },
    });

    if (!supplier) return errorResponse("Supplier not found", 404);

    if (supplier._count.purchaseOrders > 0) {
      return errorResponse(
        "Cannot deactivate supplier with pending orders",
        409
      );
    }

    await prisma.supplier.update({
      where: { id },
      data: { status: "INACTIVE" },
    });

    return successResponse(null, "Supplier deactivated successfully");
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Delete supplier error:", error);
    return errorResponse("Internal server error", 500);
  }
}
