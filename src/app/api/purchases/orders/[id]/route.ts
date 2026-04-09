// GET /api/purchases/orders/[id] — Get order details
// PUT /api/purchases/orders/[id] — Update order status (including receive)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updatePurchaseOrderSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/constants";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const order = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true } },
        items: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                isbn: true,
                totalStock: true,
                availableStock: true,
              },
            },
          },
        },
      },
    });

    if (!order) return errorResponse("Order not found", 404);

    return successResponse(order);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Get order error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const body = await req.json();
    const parsed = updatePurchaseOrderSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const order = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) return errorResponse("Order not found", 404);

    // Handle RECEIVED status — update inventory
    if (parsed.data.status === "RECEIVED" && order.status !== "RECEIVED") {
      if (order.status === "CANCELLED") {
        return errorResponse("Cannot receive a cancelled order", 400);
      }

      // Atomic: mark received + update all book stocks + create inventory logs
      const result = await prisma.$transaction(async (tx) => {
        // Update order status
        const updatedOrder = await tx.purchaseOrder.update({
          where: { id },
          data: {
            status: "RECEIVED",
            receivedDate: new Date(),
            notes: parsed.data.notes ?? order.notes,
          },
          include: {
            supplier: { select: { id: true, name: true } },
            items: {
              include: {
                book: { select: { id: true, title: true, isbn: true } },
              },
            },
          },
        });

        // Update stock for each item
        for (const item of order.items) {
          const book = await tx.book.findUnique({
            where: { id: item.bookId },
          });
          if (!book) continue;

          const newTotalStock = book.totalStock + item.quantity;
          const newAvailableStock = book.availableStock + item.quantity;

          let status: "AVAILABLE" | "LOW_STOCK" | "OUT_OF_STOCK" = "AVAILABLE";
          if (newAvailableStock === 0) status = "OUT_OF_STOCK";
          else if (newAvailableStock <= APP_CONFIG.LOW_STOCK_THRESHOLD)
            status = "LOW_STOCK";

          await tx.book.update({
            where: { id: item.bookId },
            data: {
              totalStock: newTotalStock,
              availableStock: newAvailableStock,
              status,
            },
          });

          await tx.inventoryLog.create({
            data: {
              bookId: item.bookId,
              action: "PURCHASE_RECEIVED",
              quantityChange: item.quantity,
              previousStock: book.availableStock,
              newStock: newAvailableStock,
              reason: `Purchase order ${order.orderNumber} received from supplier`,
              performedById: admin.id,
            },
          });
        }

        return updatedOrder;
      });

      return successResponse(
        result,
        "Order received and inventory updated successfully"
      );
    }

    // Handle other status updates
    const validTransitions: Record<string, string[]> = {
      DRAFT: ["ORDERED", "CANCELLED"],
      ORDERED: ["RECEIVED", "CANCELLED"],
    };

    if (parsed.data.status) {
      const allowed = validTransitions[order.status] || [];
      if (!allowed.includes(parsed.data.status)) {
        return errorResponse(
          `Cannot transition from ${order.status} to ${parsed.data.status}`,
          400
        );
      }
    }

    const updated = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: parsed.data.status || order.status,
        notes: parsed.data.notes ?? order.notes,
      },
      include: {
        supplier: { select: { id: true, name: true } },
      },
    });

    return successResponse(updated, "Order updated successfully");
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Update order error:", error);
    return errorResponse("Internal server error", 500);
  }
}
