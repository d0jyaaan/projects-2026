import { getJson, postJson } from "./gradingApi";

export interface MeResponse {
  email: string;
  subscription_status: "free" | "active" | "canceled" | "past_due";
  grades_used_this_period: number;
  free_limit: number;
  period_reset_at: string;
}

/** Current user's usage + subscription state, per GET /me. */
export async function getMe(): Promise<MeResponse> {
  return getJson<MeResponse>("/me");
}

/** Starts a Stripe Checkout session for the subscription and returns the
 * URL to open (see UpgradeScreen.tsx, which opens it via
 * WebBrowser.openAuthSessionAsync). */
export async function createCheckoutSession(): Promise<string> {
  const { url } = await postJson<{ url: string }>("/billing/create-checkout-session", {});
  return url;
}

/** Starts a Stripe billing portal session for an existing subscriber to
 * cancel, change plan, or update payment method, and returns the URL to
 * open (see UpgradeScreen.tsx). */
export async function createPortalSession(): Promise<string> {
  const { url } = await postJson<{ url: string }>("/billing/create-portal-session", {});
  return url;
}
