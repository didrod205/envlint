import { describe, it, expect } from "vitest";
import {
  scanValue,
  shannonEntropy,
  maskSecret,
  looksLikePlaceholder,
} from "../src/secrets.js";

const opts = { entropyThreshold: 4.0, entropyMinLength: 20 };

// Provider literals are assembled at runtime so this source file itself never
// contains a contiguous, scanner-flaggable secret. All values are FAKE.
describe("scanValue — provider patterns (fake fixtures)", () => {
  it("detects an AWS access key id", () => {
    const aws = "AKIA" + "IOSFODNN7EXAMPLE";
    expect(scanValue(aws, opts)?.patternId).toBe("aws-access-key");
  });

  it("detects a Stripe live key", () => {
    const stripe = "sk_" + "live_" + "4eC39HqLyjWDarjtT1zdp7dcABCDEFGH";
    expect(scanValue(stripe, opts)?.patternId).toBe("stripe-secret");
  });

  it("detects a GitHub token", () => {
    expect(scanValue("ghp_" + "a".repeat(36), opts)?.patternId).toBe("github-token");
  });

  it("detects a private key block", () => {
    expect(scanValue("-----BEGIN RSA PRIVATE KEY-----", opts)?.patternId).toBe("private-key");
  });

  it("detects a JWT", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.abcdefghij1234567890";
    expect(scanValue(jwt, opts)?.patternId).toBe("jwt");
  });
});

describe("scanValue — entropy fallback & placeholders", () => {
  it("flags a long high-entropy opaque token", () => {
    const token = "Zx9Kq2Lm8Pv3Wn7Rt4Yb6Hc1Df5Gj0";
    expect(scanValue(token, opts)).not.toBeNull();
  });

  it("ignores obvious placeholders and short/low-entropy values", () => {
    expect(scanValue("your-api-key-here", opts)).toBeNull();
    expect(scanValue("changeme", opts)).toBeNull();
    expect(scanValue("development", opts)).toBeNull();
    expect(scanValue("3000", opts)).toBeNull();
    expect(scanValue("", opts)).toBeNull();
  });
});

describe("helpers", () => {
  it("masks secrets keeping only edges", () => {
    const masked = maskSecret("abcdefghijklmnop");
    expect(masked.startsWith("abcd")).toBe(true);
    expect(masked.endsWith("mnop")).toBe(true);
    expect(masked).toContain("*");
  });

  it("computes higher entropy for random strings", () => {
    expect(shannonEntropy("aaaaaaaa")).toBeLessThan(shannonEntropy("a1B2c3D4"));
  });

  it("recognizes placeholders", () => {
    expect(looksLikePlaceholder("YOUR_TOKEN")).toBe(true);
    expect(looksLikePlaceholder("<your-token>")).toBe(true);
    expect(looksLikePlaceholder("xxxx")).toBe(true);
    expect(looksLikePlaceholder("real-looking-value-123ABC")).toBe(false);
  });
});
