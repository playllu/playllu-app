import { NextResponse } from "next/server";
import { isPlayllu } from "@/lib/brand";
import { CITY_MONEY } from "@/lib/cities/money";
import { handleStripeWebhook } from "@/lib/payments/handleStripeWebhook";

export const dynamic = "force-dynamic";

/** `/api/stripe/webhook/bangkok`: one address per city's Stripe account. */
export async function POST(request: Request, { params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  if (!isPlayllu() || !(city in CITY_MONEY)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return handleStripeWebhook(request, city);
}
