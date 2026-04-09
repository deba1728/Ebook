// GET /api/purchases/orders — List purchase orders
// POST /api/purchases/orders — Create a purchase order
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createPurchaseOrderSchema } from "@/lib/validations";
import {
  successResponse,
  errorResponse,
  parsePagination,
  buildPagination,
  generateOrderNumber,
} from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { OrderStatus } from "@/lib/prisma-types";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip } = parsePagination(searchParams);

    const where: Prisma.PurchaseOrderWhereInput = {};

    const status = searchParams.get("status") as OrderStatus | null;
    if (
      status &&
      ["DRAFT", "ORDERED", "RECEIVED", "CANCELLED"].includes(status)
    ) {
      where.status = status;
    }

    const supplierId = searchParams.get("supplierId");
    if (supplierId) {
      where.supplierId = supplierId;
    }

    const [orders, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where,
        orderBy: { orderDate: "desc" },
        skip,
        take: pageSize,
        include: {
          supplier: {
            select: { id: true, name: true },
          },
          createdBy: {
            select: { id: true, name: true },
          },
          _count: { select: { items: true } },
        },
      }),
      prisma.purchaseOrder.count({ where }),
    ]);

    return successResponse(
      orders,
      undefined,
      200,
      buildPagination(page, pageSize, total)
    );
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("List orders error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();

    const body = await req.json();
    const parsed = createPurchaseOrderSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const { supplierId, notes, items } = parsed.data;

    // Verify supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });
    if (!supplier) return errorResponse("Supplier not found", 404);
    if (supplier.status !== "ACTIVE")
      return errorResponse("Supplier is inactive", 400);

    // Verify all books exist
    const bookIds = items.map((item) => item.bookId);
    const books = await prisma.book.findMany({
      where: { id: { in: bookIds } },
    });
    if (books.length !== bookIds.length) {
      return errorResponse("One or more books not found", 404);
    }

    // Calculate totals
    const orderItems = items.map((item) => ({
      bookId: item.bookId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.quantity * item.unitPrice,
    }));

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.totalPrice,
      0
    );

    const order = await prisma.purchaseOrder.create({
      data: {
        supplierId,
        orderNumber: generateOrderNumber(),
        totalAmount,
        notes,
        createdById: admin.id,
        items: {
          create: orderItems,
        },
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

    return successResponse(order, "Purchase order created successfully", 201);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Create order error:", error);
    return errorResponse("Internal server error", 500);
  }
}
