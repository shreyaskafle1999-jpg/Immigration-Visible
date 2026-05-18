import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStripe, priceIdForPlan, type StripePlan } from "@/lib/stripe/client";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { plan?: string };
  const plan = body.plan as StripePlan | undefined;
  if (plan !== "starter" && plan !== "agency") {
    return NextResponse.json(
      { error: "plan must be 'starter' or 'agency'" },
      { status: 400 },
    );
  }

  const { data: firm } = await supabase
    .from("firms")
    .select("id, stripe_customer_id")
    .eq("owner_id", user.id)
    .maybeSingle<{ id: string; stripe_customer_id: string | null }>();
  if (!firm) {
    return NextResponse.json({ error: "Firm not found." }, { status: 404 });
  }

  const stripe = getStripe();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  let customerId = firm.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { firm_id: firm.id, owner_id: user.id },
    });
    customerId = customer.id;
    await supabase
      .from("firms")
      .update({ stripe_customer_id: customerId })
      .eq("id", firm.id);
  }

  const priceId = priceIdForPlan(plan);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: firm.id,
    metadata: { firm_id: firm.id, plan },
    success_url: `${appUrl}/dashboard?upgraded=true`,
    cancel_url: `${appUrl}/pricing`,
  });

  if (!session.url) {
    return NextResponse.json(
      { error: "Stripe did not return a checkout URL." },
      { status: 502 },
    );
  }

  return NextResponse.json({ url: session.url });
}
