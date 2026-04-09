// GET /api/books/[id] — Get a single book by ID
// PUT /api/books/[id] — Update a book (admin only)
// DELETE /api/books/[id] — Delete a book (admin only)
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateBookSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";
import { BookStatus } from "@/lib/prisma-types";
import { APP_CONFIG } from "@/lib/constants";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const book = await prisma.book.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        _count: {
          select: {
            transactions: { where: { status: "ACTIVE" } },
          },
        },
      },
    });

    if (!book) {
      return errorResponse("Book not found", 404);
    }

    return successResponse(book);
  } catch (error) {
    console.error("Get book error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    const body = await req.json();
    const parsed = updateBookSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    // Verify book exists
    const existing = await prisma.book.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Book not found", 404);
    }

    // Check ISBN uniqueness if changing
    if (parsed.data.isbn && parsed.data.isbn !== existing.isbn) {
      const duplicate = await prisma.book.findUnique({
        where: { isbn: parsed.data.isbn },
      });
      if (duplicate) {
        return errorResponse("A book with this ISBN already exists", 409);
      }
    }

    // Recalculate status if stock changed
    const availableStock =
      parsed.data.availableStock ?? existing.availableStock;
    let status: BookStatus = "AVAILABLE";
    if (availableStock === 0) {
      status = "OUT_OF_STOCK";
    } else if (availableStock <= APP_CONFIG.LOW_STOCK_THRESHOLD) {
      status = "LOW_STOCK";
    }

    const book = await prisma.book.update({
      where: { id },
      data: {
        ...parsed.data,
        status,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return successResponse(book, "Book updated successfully");
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Update book error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;

    // Verify book exists
    const book = await prisma.book.findUnique({
      where: { id },
      include: {
        _count: {
          select: { transactions: { where: { status: "ACTIVE" } } },
        },
      },
    });

    if (!book) {
      return errorResponse("Book not found", 404);
    }

    // Prevent deletion if book has active transactions
    if (book._count.transactions > 0) {
      return errorResponse(
        "Cannot delete a book with active transactions. Return all copies first.",
        409
      );
    }

    await prisma.book.delete({ where: { id } });

    return successResponse(null, "Book deleted successfully");
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Delete book error:", error);
    return errorResponse("Internal server error", 500);
  }
}
