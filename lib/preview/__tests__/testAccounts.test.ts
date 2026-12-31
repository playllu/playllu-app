import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/test-account/route";
import { testAccountsOn } from "@/lib/preview/testAccounts";

afterEach(() => vi.unstubAllEnvs());

describe("test accounts", () => {
  it("are off unless a deployment asks for them", () => {
    expect(testAccountsOn()).toBe(false);
    vi.stubEnv("TEST_ACCOUNTS", "on");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(testAccountsOn()).toBe(true);
  });

  it("are never on in production, and the address answers 404 there", async () => {
    vi.stubEnv("TEST_ACCOUNTS", "on");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(testAccountsOn()).toBe(false);
    expect((await POST()).status).toBe(404);
  });
});
