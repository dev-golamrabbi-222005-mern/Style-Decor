import { describe, it, expect } from "vitest";
import {
  canTransitionBookingStatus,
  BOOKING_STATUSES,
} from "../src/services/bookingStateMachine.js";

describe("Booking State Machine", () => {
  it("allows valid sequential workflow transitions", () => {
    expect(canTransitionBookingStatus("pendingToPay", "paymentDone")).toBe(true);
    expect(canTransitionBookingStatus("pendingToPay", "cancelled")).toBe(true);
    expect(canTransitionBookingStatus("paymentDone", "pending-approval")).toBe(true);
    expect(canTransitionBookingStatus("pending-approval", "decorator-assigned")).toBe(true);
    expect(canTransitionBookingStatus("pending-approval", "paymentDone")).toBe(true);
    expect(canTransitionBookingStatus("decorator-assigned", "planning-phase")).toBe(true);
    expect(canTransitionBookingStatus("planning-phase", "materials-prepared")).toBe(true);
    expect(canTransitionBookingStatus("materials-prepared", "on-the-way")).toBe(true);
    expect(canTransitionBookingStatus("on-the-way", "setup-in-progress")).toBe(true);
    expect(canTransitionBookingStatus("setup-in-progress", "completed")).toBe(true);
  });

  it("blocks invalid status jumps and terminal state mutations", () => {
    expect(canTransitionBookingStatus("pendingToPay", "completed")).toBe(false);
    expect(canTransitionBookingStatus("pendingToPay", "setup-in-progress")).toBe(false);
    expect(canTransitionBookingStatus("completed", "pendingToPay")).toBe(false);
    expect(canTransitionBookingStatus("cancelled", "paymentDone")).toBe(false);
    expect(canTransitionBookingStatus("decorator-assigned", "completed")).toBe(false);
  });

  it("exposes expected workflow stages", () => {
    expect(BOOKING_STATUSES).toContain("pendingToPay");
    expect(BOOKING_STATUSES).toContain("completed");
    expect(BOOKING_STATUSES).toContain("cancelled");
  });
});
