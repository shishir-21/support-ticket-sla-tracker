import { describe, expect, test } from "bun:test";

import { hashPassword, verifyPassword } from "./password";

describe("password authentication", () => {
  test("hashes and verifies a password", async () => {
    const password = "StrongPassword123!";

    const passwordHash = await hashPassword(password);

    expect(passwordHash).not.toBe(password);
    expect(await verifyPassword(password, passwordHash)).toBe(true);
    expect(await verifyPassword("WrongPassword", passwordHash)).toBe(false);
  });
});
