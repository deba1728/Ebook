// GET /api/books — List books (paginated, filterable, searchable)
// POST /api/books — Create a new book (admin only)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createBookSchema } from "@/lib/validations";
import {
  successResponse,
  errorResponse,
  parsePagination,
  buildPagination,
} from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { BookStatus } from "@/lib/prisma-types";
import { APP_CONFIG } from "@/lib/constants";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip } = parsePagination(searchParams);

    // Build filters
    const where: Prisma.BookWhereInput = {};

    // Search across title, author, isbn
    const search = searchParams.get("search") || searchParams.get("q");
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { author: { contains: search } },
        { isbn: { contains: search } },
        { publisher: { contains: search } },
      ];
    }

    // Filter by category
    const categoryId = searchParams.get("categoryId");
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Filter by status
    const status = searchParams.get("status") as BookStatus | null;
    if (status && ["AVAILABLE", "LOW_STOCK", "OUT_OF_STOCK"].includes(status)) {
      where.status = status;
    }

    // Filter by author
    const author = searchParams.get("author");
    if (author) {
      where.author = { contains: author };
    }

    // Sort
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
    const orderBy: Prisma.BookOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
      prisma.book.count({ where }),
    ]);

    return successResponse(
      books,
      undefined,
      200,
      buildPagination(page, pageSize, total)
    );
  } catch (error) {
    console.error("List books error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await req.json();
    const parsed = createBookSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const data = parsed.data;

    // Check duplicate ISBN
    const existingBook = await prisma.book.findUnique({
      where: { isbn: data.isbn },
    });
    if (existingBook) {
      return errorResponse("A book with this ISBN already exists", 409);
    }

    // Determine status based on stock
    let status: BookStatus = "AVAILABLE";
    if (data.availableStock === 0) {
      status = "OUT_OF_STOCK";
    } else if (data.availableStock <= APP_CONFIG.LOW_STOCK_THRESHOLD) {
      status = "LOW_STOCK";
    }

    const book = await prisma.book.create({
      data: {
        ...data,
        status,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return successResponse(book, "Book created successfully", 201);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Create book error:", error);
    return errorResponse("Internal server error", 500);
  }
}
