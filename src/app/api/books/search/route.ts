// GET /api/books/search — Public search endpoint
export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";

    if (!query || query.length < 2) {
      return errorResponse("Search query must be at least 2 characters", 400);
    }

    const limit = Math.min(
      parseInt(searchParams.get("limit") || "20", 10),
      50
    );

    const books = await prisma.book.findMany({
      where: {
        OR: [
          { title: { contains: query } },
          { author: { contains: query } },
          { isbn: { contains: query } },
          { publisher: { contains: query } },
          {
            category: {
              name: { contains: query },
            },
          },
        ],
      },
      take: limit,
      select: {
        id: true,
        title: true,
        author: true,
        isbn: true,
        availableStock: true,
        totalStock: true,
        status: true,
        coverImageUrl: true,
        category: {
          select: { id: true, name: true },
        },
      },
      orderBy: { title: "asc" },
    });

    return successResponse(books, `Found ${books.length} results`);
  } catch (error) {
    console.error("Book search error:", error);
    return errorResponse("Internal server error", 500);
  }
}
