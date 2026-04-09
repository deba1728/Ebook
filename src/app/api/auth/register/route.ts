// POST /api/auth/register — Register a new user
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import { successResponse, errorResponse, generateMembershipId } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((i) => i.message).join(", "),
        422
      );
    }

    const { name, email, password, role } = parsed.data;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return errorResponse("A user with this email already exists", 409);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Hardcode STUDENT role for public registrations to prevent privilege escalation
    const assignedRole = "STUDENT";
    const membershipId = generateMembershipId();

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: assignedRole,
        membershipId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        membershipId: true,
        status: true,
        createdAt: true,
      },
    });

    return successResponse(user, "User registered successfully", 201);
  } catch (error) {
    console.error("Registration error:", error);
    return errorResponse("Internal server error", 500);
  }
}
