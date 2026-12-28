import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Ouvre directement l'espace Stripe de la personne connectée (carte,
// factures, résiliation), sans passer par un lien envoyé par email.
export async function POST(request) {
  const { origin } = new URL(request.url);
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.redirect(`${origin}/login`, 303);

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .single();

  try {
    if (!subscription?.stripe_customer_id) {
      throw new Error("aucun client Stripe rattaché à ce compte");
    }
    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: `${origin}/compte`,
      locale: "fr",
    });
    return NextResponse.redirect(session.url, 303);
  } catch (error) {
    console.error("Portail Stripe :", user.id, error.message);
    return NextResponse.redirect(`${origin}/compte?abonnement=indisponible`, 303);
  }
}
