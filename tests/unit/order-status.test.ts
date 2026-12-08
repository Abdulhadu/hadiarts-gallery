import { describe, expect, it } from "vitest";
import { allowedMoves, canMove, ORDER_STATUSES, statusLabel } from "@/modules/orders/order-status";

describe("order statuses", () => {
  it("names every status in Hadi's words, in order", () => {
    expect(ORDER_STATUSES.map(statusLabel)).toEqual([
      "New",
      "Quoted",
      "Paid",
      "Sketch sent",
      "Painting",
      "Shipped",
      "Delivered",
      "Cancelled",
    ]);
  });

  it("moves one step forward, one step back, or to Cancelled", () => {
    expect(allowedMoves("new")).toEqual(["quoted", "cancelled"]);
    expect(allowedMoves("paid")).toEqual(["sketch_sent", "quoted", "cancelled"]);
    expect(allowedMoves("shipped")).toEqual(["delivered", "painting", "cancelled"]);
  });

  it("treats Delivered and Cancelled as final", () => {
    expect(allowedMoves("delivered")).toEqual([]);
    expect(allowedMoves("cancelled")).toEqual([]);
  });

  it("refuses skipping steps and staying put", () => {
    expect(canMove("new", "paid")).toBe(false);
    expect(canMove("quoted", "quoted")).toBe(false);
    expect(canMove("painting", "shipped")).toBe(true);
  });
});
