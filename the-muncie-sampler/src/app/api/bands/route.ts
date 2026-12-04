
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    // Check who is logged in
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json(
        { error: "You must be logged in to create a band." },
        { status: 401 }
      );
    }

    // Read the information from the form
    const body = await request.json();
    const { name, description } = body;

    // Validate the band name
    if (
      typeof name !== "string" ||
      name.trim().length === 0 ||
      name.trim().length > 100 ||
      (description !== undefined &&
        (typeof description !== "string" ||
          description.length > 2000))
    ) {
      return NextResponse.json(
        { error: "Invalid band information." },
        { status: 400 }
      );
    }

    // Create the band and its owner together
    const band = await prisma.band.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        members: {
          create: {
            user: {
              connect: { id: session.user.id },
            },
            role: "OWNER",
          },
        },
      },
    });

    return NextResponse.json(
      { message: "Band created successfully!", band },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating band:", error);

    return NextResponse.json(
      { error: "Unable to create band." },
      { status: 500 }
    );
  }
}
