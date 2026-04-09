// GET /api/purchases/suppliers — List suppliers
// POST /api/purchases/suppliers — Create a supplier
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createSupplierSchema } from "@/lib/validations";
import {
  successResponse,
  errorResponse,
  parsePagination,
  buildPagination,
} from "@/lib/utils";
import { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip } = parsePagination(searchParams);

    const where: Prisma.SupplierWhereInput = {};

    const search = searchParams.get("search");
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { contactPerson: { contains: search } },
      ];
    }

    const status = searchParams.get("status");
    if (status === "ACTIVE" || status === "INACTIVE") {
      where.status = status;
    }

    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        include: {
          _count: { select: { purchaseOrders: true } },
        },
      }),
      prisma.supplier.count({ where }),
    ]);

    return successResponse(
      suppliers,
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
    console.error("List suppliers error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await req.json();
    const parsed = createSupplierSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const supplier = await prisma.supplier.create({
      data: parsed.data,
    });

    return successResponse(supplier, "Supplier created successfully", 201);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Create supplier error:", error);
    return errorResponse("Internal server error", 500);
  }
}
