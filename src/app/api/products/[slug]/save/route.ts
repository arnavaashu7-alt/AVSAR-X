import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const { slug } = await context.params;
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const existing = await prisma.savedProduct.findUnique({
    where: { userId_productId: { userId: auth.user.id, productId: product.id } },
  });

  if (existing) {
    await prisma.savedProduct.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }

  await prisma.savedProduct.create({
    data: { userId: auth.user.id, productId: product.id },
  });
  return NextResponse.json({ saved: true });
}
