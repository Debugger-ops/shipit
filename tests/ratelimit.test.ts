import { beforeEach, describe, expect, it } from "vitest";
import { _clearRateLimits, rateLimit, resetRateLimit } from "@/lib/ratelimit";

beforeEach(() => _clearRateLimits());

describe("rateLimit", () => {
  it("allows up to the limit then blocks with a retry time", () => {
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 60_000, 1000).ok).toBe(true);
    const r = rateLimit("k", 3, 60_000, 1000);
    expect(r.ok).toBe(false);
    expect(r.retryAfterSec).toBe(60);
  });
  it("tracks keys independently", () => {
    rateLimit("a", 1, 1000, 0); expect(rateLimit("a", 1, 1000, 0).ok).toBe(false);
    expect(rateLimit("b", 1, 1000, 0).ok).toBe(true);
  });
  it("resets after the window", () => {
    rateLimit("k", 1, 1000, 0); expect(rateLimit("k", 1, 1000, 500).ok).toBe(false);
    expect(rateLimit("k", 1, 1000, 1001).ok).toBe(true);
  });
  it("resetRateLimit clears a key (e.g. after a successful login)", () => {
    rateLimit("k", 1, 1000, 0); resetRateLimit("k"); expect(rateLimit("k", 1, 1000, 1).ok).toBe(true);
  });
});
