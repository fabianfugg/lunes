import { describe, expect, it } from "vitest";
import { classifyAuthError } from "@/lib/auth-errors";

describe("Auth error classification", () => {
  it("distinguishes transport failures from invalid credentials", () => {
    expect(classifyAuthError(new TypeError("Failed to fetch"))).toBe("network");
    expect(classifyAuthError({ name: "AuthRetryableFetchError", status: 0 })).toBe("network");
  });
  it("identifies an unconfirmed email", () => {
    expect(classifyAuthError({ code: "email_not_confirmed", status: 400 })).toBe("unconfirmed");
  });
  it("identifies request and email sending limits", () => {
    expect(classifyAuthError({ status: 429 })).toBe("rate-limit");
    expect(classifyAuthError({ code: "over_email_send_rate_limit" })).toBe("rate-limit");
    expect(classifyAuthError({ code: "over_request_rate_limit" })).toBe("rate-limit");
  });
  it("identifies the insecure password rejection observed in the production logs", () => {
    expect(
      classifyAuthError({
        status: 422,
        message: "Password is known to be weak and easy to guess, please choose a different one.",
      }),
    ).toBe("weak-password");
    expect(classifyAuthError({ code: "weak_password" })).toBe("weak-password");
  });
  it("identifies internal and database failures without blaming credentials", () => {
    expect(classifyAuthError({ name: "AuthRetryableFetchError", status: 500 })).toBe("internal");
    expect(
      classifyAuthError({
        status: 500,
        code: "unexpected_failure",
        message: "Database error saving new user",
      }),
    ).toBe("internal");
    expect(classifyAuthError(new Error("Unknown error"))).toBe("internal");
    expect(classifyAuthError(null)).toBe("internal");
  });
  it("identifies actual invalid credentials", () => {
    expect(classifyAuthError({ code: "invalid_credentials", status: 400 })).toBe("credentials");
  });
});
