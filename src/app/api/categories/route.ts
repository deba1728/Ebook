// GET /api/categories — List categories
// POST /api/categories — Create category (admin)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createCategorySchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { books: true } },
      },
    });

    return successResponse(categories);
  } catch (error) {
    console.error("List categories error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await req.json();
    const parsed = createCategorySchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const existing = await prisma.category.findFirst({
      where: {
        OR: [
          { name: parsed.data.name },
          { slug: parsed.data.slug },
        ],
      },
    });

    if (existing) {
      return errorResponse("Category with this name or slug already exists", 409);
    }

    const category = await prisma.category.create({
      data: parsed.data,
    });

    return successResponse(category, "Category created successfully", 201);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Create category error:", error);
    return errorResponse("Internal server error", 500);
  }
}
