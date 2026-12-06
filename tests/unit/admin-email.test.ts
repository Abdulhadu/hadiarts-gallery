import { describe, expect, it } from "vitest";
import { isAdminEmail } from "@/modules/auth/admin-email";

describe("isAdminEmail", () => {
  it("matches the admin address ignoring case and spaces", () => {
    expect(isAdminEmail(" Hadi27767@Gmail.com ", "hadi27767@gmail.com")).toBe(true);
  });

  it("refuses any other address", () => {
    expect(isAdminEmail("someone@gmail.com", "hadi27767@gmail.com")).toBe(false);
  });

  it("refuses a look-alike that only contains the admin address", () => {
    expect(isAdminEmail("hadi27767@gmail.com.evil.io", "hadi27767@gmail.com")).toBe(false);
  });

  it("refuses everyone when no admin address is configured", () => {
    expect(isAdminEmail("a@b.com", undefined)).toBe(false);
    expect(isAdminEmail("a@b.com", " ")).toBe(false);
  });

  it("refuses an empty or missing email", () => {
    expect(isAdminEmail("", "hadi27767@gmail.com")).toBe(false);
    expect(isAdminEmail(null, "hadi27767@gmail.com")).toBe(false);
    expect(isAdminEmail(undefined, "hadi27767@gmail.com")).toBe(false);
  });
});
