import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A CZECH GAME IS CHARGED IN CROWNS ON THE CZECH ACCOUNT, a Thai one in baht on
 * the Thai account, and no mistake in the settings makes it otherwise.
 */
const created: { key: string; params: Record<string, unknown> }[] = [];
vi.mock("stripe", () => ({
  default: class {
    constructor(private key: string) {}
    checkout = {
      sessions: {
        create: async (params: Record<string, unknown>) => {
          created.push({ key: this.key, params });
          return { id: "cs_test", client_secret: "secret" };
        },
      },
    };
  },
}));

const rpc = vi.fn(async (name: string) => ({ data: name === "settle_checkout_session" ? "booked" : "unknown", error: null }));
vi.mock("@/lib/supabase/clients", () => ({
  createServiceRoleSupabaseClient: () => ({
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
  }),
}));
vi.mock("@/lib/payments/purchaseEmails", () => ({ sendPurchaseEmails: async () => {} }));

import { createEmbeddedSession, embeddedCheckoutEnabled } from "@/lib/payments/embeddedCheckout";
import { handleStripeWebhook } from "@/lib/payments/handleStripeWebhook";
import { stripeAccount } from "@/lib/payments/stripeAccount";

const input = (city: string, amountCzk: number) => ({
  city,
  line: { name: "Game", amountCzk },
  reference: "ref",
  kind: "booking" as const,
  customerEmail: null,
  returnUrl: "https://playllu.com/payment/return",
  legal: { summary: "s", termsBox: "t", locale: "en" as const, termsVersion: "2.0" },
});

const event = (city: string | null, currency: string, amount_total: number) =>
  JSON.stringify({
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_1", client_reference_id: "ref", payment_status: "paid", amount_total, currency,
        metadata: city ? { city } : {},
      },
    },
  });

function signed(body: string, secret: string): Request {
  const at = Math.floor(Date.now() / 1000);
  const mac = createHmac("sha256", secret).update(`${at}.${body}`, "utf8").digest("hex");
  return new Request("https://playllu.com/api/stripe/webhook", {
    method: "POST", body, headers: { "stripe-signature": `t=${at},v1=${mac}` },
  });
}

beforeEach(() => {
  created.length = 0;
  rpc.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("NEXT_PUBLIC_SITE_BRAND", "playllu");
  vi.stubEnv("STRIPE_SECRET_KEY", "key-prague");
  vi.stubEnv("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "pub-prague");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "hook-prague");
  vi.stubEnv("STRIPE_SECRET_KEY_BANGKOK", "key-bangkok");
  vi.stubEnv("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_BANGKOK", "pub-bangkok");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET_BANGKOK", "hook-bangkok");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("opening a payment", () => {
  it("charges a Prague game in crowns, by card, on Prague's account", async () => {
    await createEmbeddedSession(input("prague", 180));
    const [{ key, params }] = created;
    expect(key).toBe("key-prague");
    expect(params.payment_method_types).toEqual(["card"]);
    expect(params).toMatchObject({
      metadata: { city: "prague" },
      line_items: [{ price_data: { currency: "czk", unit_amount: 18000 } }],
    });
  });

  it("charges a Bangkok game in baht, by card or PromptPay, on Bangkok's account", async () => {
    await createEmbeddedSession(input("bangkok", 300));
    const [{ key, params }] = created;
    expect(key).toBe("key-bangkok");
    expect(params.payment_method_types).toEqual(["card", "promptpay"]);
    expect(params).toMatchObject({
      metadata: { city: "bangkok" },
      line_items: [{ price_data: { currency: "thb", unit_amount: 30000 } }],
    });
  });

  it("opens nothing for a city without its own keys, whatever Prague has", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY_BANGKOK", "");
    expect(embeddedCheckoutEnabled("bangkok")).toBe(false);
    expect(await createEmbeddedSession(input("bangkok", 300))).toBeNull();
    expect(embeddedCheckoutEnabled("zurich")).toBe(false);
    expect(created).toEqual([]);
  });

  it("refuses Prague's key pasted into Bangkok's setting", () => {
    vi.stubEnv("STRIPE_SECRET_KEY_BANGKOK", "key-prague");
    expect(stripeAccount("bangkok")).toBeNull();
  });
});

describe("the payment coming back", () => {
  it("settles baht for Bangkok and names the currency to the database", async () => {
    await handleStripeWebhook(signed(event("bangkok", "thb", 30000), "hook-bangkok"), "bangkok");
    expect(rpc).toHaveBeenCalledWith("settle_checkout_session", { p_stripe_session_id: "cs_1", p_amount_czk: 300, p_currency: "THB" });
  });

  it("settles crowns for Prague exactly as before, also on a form opened before there were cities", async () => {
    await handleStripeWebhook(signed(event(null, "czk", 18000), "hook-prague"), "prague");
    expect(rpc).toHaveBeenCalledWith("settle_checkout_session", { p_stripe_session_id: "cs_1", p_amount_czk: 180 });
  });

  it("touches nothing when the city or the currency is another one", async () => {
    await handleStripeWebhook(signed(event("prague", "czk", 30000), "hook-bangkok"), "bangkok");
    await handleStripeWebhook(signed(event("bangkok", "czk", 30000), "hook-bangkok"), "bangkok");
    await handleStripeWebhook(signed(event("prague", "thb", 18000), "hook-prague"), "prague");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects an event signed by the other account", async () => {
    const response = await handleStripeWebhook(signed(event("bangkok", "thb", 30000), "hook-prague"), "bangkok");
    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
});
