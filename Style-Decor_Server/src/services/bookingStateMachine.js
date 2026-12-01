const BOOKING_STATUSES = [
  "pendingToPay",
  "paymentDone",
  "pending-approval",
  "decorator-assigned",
  "planning-phase",
  "materials-prepared",
  "on-the-way",
  "setup-in-progress",
  "completed",
  "cancelled",
];

const ALLOWED_TRANSITIONS = {
  pendingToPay: ["paymentDone", "cancelled"],
  paymentDone: ["pending-approval", "cancelled"],
  "pending-approval": ["decorator-assigned", "paymentDone"],
  "decorator-assigned": ["planning-phase"],
  "planning-phase": ["materials-prepared"],
  "materials-prepared": ["on-the-way"],
  "on-the-way": ["setup-in-progress"],
  "setup-in-progress": ["completed"],
  completed: [],
  cancelled: [],
};

function canTransitionBookingStatus(fromStatus, toStatus) {
  if (!fromStatus || !toStatus) return false;
  const allowed = ALLOWED_TRANSITIONS[fromStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}

module.exports = {
  BOOKING_STATUSES,
  ALLOWED_TRANSITIONS,
  canTransitionBookingStatus,
};
