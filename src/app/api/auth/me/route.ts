import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      status: user.status,
      mfaEnabled: user.mfaEnabled,
      mfaVerified: user.mfaVerified,
      locale: user.locale,
      avatarColor: user.avatarColor,
    },
  });
}
