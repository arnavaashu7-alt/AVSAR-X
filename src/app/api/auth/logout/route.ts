import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    await prisma.session.deleteMany({ where: { id: user.sessionId } });
    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "LOGOUT",
      resource: "Session",
      resourceId: user.sessionId,
    });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
