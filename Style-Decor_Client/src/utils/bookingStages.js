export const BOOKING_TIMELINE_STAGES = [
  { key: "pendingToPay", label: "Booked", desc: "Reservation placed" },
  { key: "paymentDone", label: "Paid", desc: "Payment confirmed" },
  { key: "pending-approval", label: "Assigned", desc: "Awaiting decorator" },
  { key: "decorator-assigned", label: "Accepted", desc: "Decorator confirmed" },
  { key: "planning-phase", label: "Planning", desc: "Design blueprint ready" },
  { key: "materials-prepared", label: "Materials", desc: "Props & florals packed" },
  { key: "on-the-way", label: "En Route", desc: "Team heading to venue" },
  { key: "setup-in-progress", label: "Setup", desc: "On-site styling active" },
  { key: "completed", label: "Completed", desc: "Event setup finished" },
];

export function getStageIndex(status) {
  return BOOKING_TIMELINE_STAGES.findIndex((s) => s.key === status);
}

export function formatBookingStatus(status = "") {
  if (!status) return "Unknown";
  return status
    .replace(/-/g, " ")
    .replace(/([A-Z])/g, " $1")
    .trim();
}
