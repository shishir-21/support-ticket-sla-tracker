import { describe, expect, test } from "bun:test";

process.env.JWT_SECRET ??= "test-secret-that-is-long-enough";

const { createAccessToken } = await import("../auth/token");
const { createContext, requireAuth, requireRole } = await import("./context");

describe("GraphQL authentication context", () => {
  test("reads a valid Bearer token", async () => {
    const token = await createAccessToken({ userId: "user-1", role: "AGENT" });
    const context = await createContext(
      new Request("http://localhost/graphql", {
        headers: { authorization: `Bearer ${token}` },
      }),
    );

    expect(requireAuth(context)).toEqual({ userId: "user-1", role: "AGENT" });
    expect(requireRole(context, "AGENT").userId).toBe("user-1");
  });

  test("rejects absent and malformed authentication", async () => {
    const context = await createContext(new Request("http://localhost/graphql"));
    expect(() => requireAuth(context)).toThrow("Authentication is required");

    const malformed = await createContext(
      new Request("http://localhost/graphql", { headers: { authorization: "Token nope" } }),
    );
    expect(() => requireRole(malformed, "AGENT")).toThrow("Authentication is required");
  });
});
