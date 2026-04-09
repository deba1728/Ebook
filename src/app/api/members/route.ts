// GET /api/members — List all members (admin only)
// POST /api/members — Create a new member (admin only)
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createMemberSchema } from "@/lib/validations";
import {
  successResponse,
  errorResponse,
  parsePagination,
  buildPagination,
  generateMembershipId,
} from "@/lib/utils";
import { Prisma } from "@prisma/client";
import { UserStatus } from "@/lib/prisma-types";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip } = parsePagination(searchParams);

    const where: Prisma.UserWhereInput = { role: "STUDENT" };

    // Search by name, email, membershipId
    const search = searchParams.get("search");
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { membershipId: { contains: search } },
      ];
    }

    // Filter by status
    const status = searchParams.get("status") as UserStatus | null;
    if (status && ["ACTIVE", "SUSPENDED", "INACTIVE"].includes(status)) {
      where.status = status;
    }

    const [members, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        select: {
          id: true,
          name: true,
          email: true,
          membershipId: true,
          phone: true,
          borrowingLimit: true,
          status: true,
          createdAt: true,
          _count: {
            select: {
              transactions: { where: { status: "ACTIVE" } },
              fines: { where: { status: "UNPAID" } },
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return successResponse(
      members,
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
    console.error("List members error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await req.json();
    const parsed = createMemberSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const { name, email, password, phone, borrowingLimit } = parsed.data;

    // Check duplicate email
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return errorResponse("A user with this email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const membershipId = generateMembershipId();

    const member = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "STUDENT",
        membershipId,
        phone,
        borrowingLimit,
      },
      select: {
        id: true,
        name: true,
        email: true,
        membershipId: true,
        phone: true,
        borrowingLimit: true,
        status: true,
        createdAt: true,
      },
    });

    return successResponse(member, "Member created successfully", 201);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === "Unauthorized")
        return errorResponse("Unauthorized", 401);
      if (error.message.includes("Admin"))
        return errorResponse("Admin access required", 403);
    }
    console.error("Create member error:", error);
    return errorResponse("Internal server error", 500);
  }
}
