const express = require("express");
const { ObjectId } = require("mongodb");
const { validateBody, validateObjectId } = require("../middlewares/validate");
const {
  bookingCreateSchema,
  bookingUpdateSchema,
  bookingAssignSchema,
  bookingStatusUpdateSchema,
} = require("../validators/schemas");
const { canTransitionBookingStatus } = require("../services/bookingStateMachine");
const { calculatePackageQuote } = require("../services/pricing");

function createBookingsRouter({ collections, auth }) {
  const router = express.Router();
  const { bookingsCollection, usersCollection, packagesCollection, decoratorsCollection } =
    collections;
  const { verifyFirebaseToken, blockDemoMutations, requireAdmin, requireDecoratorOrAdmin } = auth;

  router.post(
    "/",
    verifyFirebaseToken,
    blockDemoMutations,
    validateBody(bookingCreateSchema),
    async (req, res, next) => {
    try {
      const payload = req.validatedBody;
      const user = await usersCollection.findOne({ email: req.decoded_email });
      if (user?.status === "banned") {
        return res.status(403).send({ message: "Forbidden: Account suspended" });
      }

      let authoritativePrice = payload.price;
      let authoritativePackageName = payload.packageName;
      let authoritativeServiceName = payload.serviceName;

      if (payload.packageId && ObjectId.isValid(payload.packageId)) {
        const pkg = await packagesCollection.findOne({ _id: new ObjectId(payload.packageId) });
        if (!pkg) {
          return res.status(404).send({ message: "Selected package not found" });
        }
        authoritativePackageName = pkg.package_name;
        authoritativeServiceName = pkg.parent_service || payload.serviceName;
        authoritativePrice = calculatePackageQuote({
          basePrice: pkg.price,
          guestTier: payload.guestTier,
          addons: payload.addons,
        });
      }

      const booking = {
        userEmail: req.decoded_email,
        userName: payload.userName || user?.displayName || "Client",
        packageId: payload.packageId || null,
        serviceName: authoritativeServiceName,
        packageName: authoritativePackageName,
        price: authoritativePrice,
        bookingDate: payload.bookingDate,
        location: payload.location,
        serviceMode: payload.serviceMode,
        guestTier: payload.guestTier || "intimate",
        addons: payload.addons || [],
        notes: payload.notes || "",
        status: "pendingToPay",
        paymentStatus: "unPaid",
        statusHistory: [{ status: "pendingToPay", timestamp: new Date() }],
        createdAt: new Date(),
      };

      const result = await bookingsCollection.insertOne(booking);
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/", verifyFirebaseToken, async (req, res, next) => {
    try {
      const { email, status, decoratorEmail } = req.query;
      const decodedEmail = req.decoded_email;
      const user = await usersCollection.findOne({ email: decodedEmail });
      const isAdmin = user?.role === "admin";
      const isDecorator = user?.role === "decorator";

      const query = {};

      if (isAdmin) {
        if (email) query.userEmail = email;
        if (decoratorEmail) query.decoratorEmail = decoratorEmail;
      } else if (isDecorator && decoratorEmail) {
        if (decoratorEmail !== decodedEmail) {
          return res
            .status(403)
            .send({ message: "Forbidden: Cannot inspect another decorator's bookings" });
        }
        query.decoratorEmail = decodedEmail;
      } else if (email) {
        if (email !== decodedEmail) {
          return res
            .status(403)
            .send({ message: "Forbidden: You cannot view others' bookings" });
        }
        query.userEmail = email;
      } else {
        return res
          .status(403)
          .send({ message: "Forbidden: Insufficient permissions to list all bookings" });
      }

      if (status) {
        query.status = status;
      }

      const result = await bookingsCollection
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id", verifyFirebaseToken, validateObjectId("id"), async (req, res, next) => {
    try {
      const booking = await bookingsCollection.findOne({ _id: new ObjectId(req.params.id) });
      if (!booking) {
        return res.status(404).send({ message: "Booking not found" });
      }
      const user = await usersCollection.findOne({ email: req.decoded_email });
      const isAuthorized =
        booking.userEmail === req.decoded_email ||
        booking.decoratorEmail === req.decoded_email ||
        user?.role === "admin";

      if (!isAuthorized) {
        return res.status(403).send({ message: "Forbidden: Access denied" });
      }
      res.send(booking);
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    "/:id",
    verifyFirebaseToken,
    blockDemoMutations,
    validateObjectId("id"),
    validateBody(bookingUpdateSchema),
    async (req, res, next) => {
      try {
        const booking = await bookingsCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!booking) {
          return res.status(404).send({ message: "Booking not found" });
        }

        const user = await usersCollection.findOne({ email: req.decoded_email });
        if (booking.userEmail !== req.decoded_email && user?.role !== "admin") {
          return res.status(403).send({ message: "You don't have permission to edit this" });
        }

        const updateFields = { updatedAt: new Date() };
        const { bookingDate, location, notes, status } = req.validatedBody;
        if (bookingDate !== undefined) updateFields.bookingDate = bookingDate;
        if (location !== undefined) updateFields.location = location;
        if (notes !== undefined) updateFields.notes = notes;

        if (status === "cancelled") {
          if (booking.paymentStatus === "Paid") {
            return res
              .status(400)
              .send({ message: "Paid bookings cannot be directly cancelled online" });
          }
          if (!canTransitionBookingStatus(booking.status, "cancelled")) {
            return res
              .status(400)
              .send({ message: `Cannot cancel booking from status '${booking.status}'` });
          }
          updateFields.status = "cancelled";
        }

        const result = await bookingsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: updateFields }
        );
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/assign/:id",
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    validateObjectId("id"),
    validateBody(bookingAssignSchema),
    async (req, res, next) => {
      try {
        const { decoratorEmail } = req.validatedBody;
        const booking = await bookingsCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!booking) return res.status(404).send({ message: "Booking not found" });

        if (!canTransitionBookingStatus(booking.status, "pending-approval")) {
          return res.status(400).send({
            message: `Cannot assign decorator when booking status is '${booking.status}'`,
          });
        }

        const decorator = await decoratorsCollection.findOne({ email: decoratorEmail });
        if (!decorator) {
          return res.status(404).send({ message: "Decorator not found" });
        }

        const result = await bookingsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          {
            $set: {
              decoratorEmail,
              status: "pending-approval",
              assignedAt: new Date(),
              updatedAt: new Date(),
            },
          }
        );
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/:id/accept",
    verifyFirebaseToken,
    blockDemoMutations,
    requireDecoratorOrAdmin,
    validateObjectId("id"),
    async (req, res, next) => {
      try {
        const booking = await bookingsCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!booking) return res.status(404).send({ message: "Booking not found" });

        if (
          req.currentUser?.role !== "admin" &&
          booking.decoratorEmail !== req.decoded_email
        ) {
          return res.status(403).send({ message: "Forbidden: Not assigned to this booking" });
        }

        if (!canTransitionBookingStatus(booking.status, "decorator-assigned")) {
          return res.status(400).send({
            message: `Invalid state transition from '${booking.status}' to 'decorator-assigned'`,
          });
        }

        const result = await bookingsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          {
            $set: {
              status: "decorator-assigned",
              decoratorName: req.body?.decoratorName || req.currentUser?.displayName || "Decorator",
              decoratorPhoto: req.body?.decoratorPhoto || req.currentUser?.photoURL || "",
              acceptedAt: new Date(),
              updatedAt: new Date(),
            },
          }
        );
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/:id/reject",
    verifyFirebaseToken,
    blockDemoMutations,
    requireDecoratorOrAdmin,
    validateObjectId("id"),
    async (req, res, next) => {
      try {
        const booking = await bookingsCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!booking) return res.status(404).send({ message: "Booking not found" });

        if (
          req.currentUser?.role !== "admin" &&
          booking.decoratorEmail !== req.decoded_email
        ) {
          return res.status(403).send({ message: "Forbidden: Not assigned to this booking" });
        }

        if (!canTransitionBookingStatus(booking.status, "paymentDone")) {
          return res.status(400).send({
            message: `Invalid state transition from '${booking.status}' to 'paymentDone'`,
          });
        }

        const result = await bookingsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          {
            $set: { status: "paymentDone", updatedAt: new Date() },
            $unset: { decoratorEmail: "" },
          }
        );
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/:id/status",
    verifyFirebaseToken,
    blockDemoMutations,
    requireDecoratorOrAdmin,
    validateObjectId("id"),
    validateBody(bookingStatusUpdateSchema),
    async (req, res, next) => {
      try {
        const { status } = req.validatedBody;
        const booking = await bookingsCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!booking) return res.status(404).send({ message: "Booking not found" });

        if (
          req.currentUser?.role !== "admin" &&
          booking.decoratorEmail !== req.decoded_email
        ) {
          return res.status(403).send({ message: "Forbidden: Not assigned to this booking" });
        }

        if (!canTransitionBookingStatus(booking.status, status)) {
          return res.status(400).send({
            message: `Invalid state transition from '${booking.status}' to '${status}'`,
          });
        }

        const updateFields = { status, updatedAt: new Date() };
        if (status === "completed") {
          updateFields.completedAt = new Date();
        }

        const result = await bookingsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: updateFields }
        );
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

module.exports = { createBookingsRouter };
