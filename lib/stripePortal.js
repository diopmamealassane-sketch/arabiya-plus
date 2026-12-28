// Portail client Stripe : carte bancaire, factures, résiliation.
const STRIPE_PORTAL_URL =
  "https://billing.stripe.com/p/login/aFa14n3kS4F963b5Tqe7m00";

export function stripePortalUrl(email) {
  return `${STRIPE_PORTAL_URL}?prefilled_email=${encodeURIComponent(email)}`;
}
