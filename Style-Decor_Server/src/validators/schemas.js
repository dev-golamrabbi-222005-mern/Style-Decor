const { z } = require("zod");

const userCreateSchema = z.object({
  email: z.string().email(),
  displayName: z.string().trim().min(1).max(120),
  photoURL: z.string().url().optional().or(z.literal("")),
});

const decoratorApplySchema = z.object({
  email: z.string().email(),
  displayName: z.string().trim().min(2).max(120),
  photoURL: z.string().url().optional().or(z.literal("")),
  experience: z.coerce.number().min(0).max(60),
  specialty: z.string().trim().max(120).optional(),
});

const decoratorStatusSchema = z.object({
  applicationStatus: z.enum(["approved", "rejected", "pending"]),
  email: z.string().email().optional(),
});

const decoratorAvailabilitySchema = z.object({
  status: z.enum(["available", "assigned", "inactive", "banned"]),
});

const serviceCreateSchema = z.object({
  service_name: z.string().trim().min(2).max(120),
  cost: z.coerce.number().positive().max(10000000),
  unit: z.string().trim().min(1).max(60),
  category: z.enum(["home", "wedding", "office", "seminar", "meeting", "consultation"]),
  description: z.string().trim().min(10).max(2000),
  image: z.string().url(),
});

const bookingCreateSchema = z.object({
  packageId: z.string().optional(),
  packageName: z.string().trim().min(2).max(160),
  serviceName: z.string().trim().min(2).max(160),
  price: z.coerce.number().positive().max(10000000),
  bookingDate: z.string().trim().min(4).max(40),
  location: z.string().trim().min(2).max(300),
  serviceMode: z.enum(["on-site", "in-studio"]).optional().default("on-site"),
  guestTier: z.string().trim().max(60).optional(),
  addons: z.array(z.string().trim().max(80)).max(10).optional().default([]),
  notes: z.string().trim().max(1000).optional(),
  userName: z.string().trim().max(120).optional(),
});

const bookingUpdateSchema = z.object({
  bookingDate: z.string().trim().min(4).max(40).optional(),
  location: z.string().trim().min(2).max(300).optional(),
  notes: z.string().trim().max(1000).optional(),
  status: z.enum(["cancelled"]).optional(),
});

const bookingAssignSchema = z.object({
  decoratorEmail: z.string().email(),
  status: z.enum(["pending-approval"]).optional().default("pending-approval"),
  assignRequestAt: z.string().or(z.date()).optional(),
});

const bookingStatusUpdateSchema = z.object({
  status: z.enum([
    "planning-phase",
    "materials-prepared",
    "on-the-way",
    "setup-in-progress",
    "completed",
  ]),
});

const checkoutSessionSchema = z.object({
  bookingId: z.string().min(1),
});

const reviewCreateSchema = z.object({
  bookingId: z.string().min(1),
  ratings: z.coerce.number().int().min(1).max(5),
  review: z.string().trim().min(5).max(1000),
});

const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email(),
  message: z.string().trim().min(5).max(3000),
});

const newsletterSchema = z.object({
  email: z.string().email(),
});

module.exports = {
  userCreateSchema,
  decoratorApplySchema,
  decoratorStatusSchema,
  decoratorAvailabilitySchema,
  serviceCreateSchema,
  bookingCreateSchema,
  bookingUpdateSchema,
  bookingAssignSchema,
  bookingStatusUpdateSchema,
  checkoutSessionSchema,
  reviewCreateSchema,
  contactMessageSchema,
  newsletterSchema,
};
