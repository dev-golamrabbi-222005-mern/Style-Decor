const express = require("express");
const { ObjectId } = require("mongodb");
const { validateBody } = require("../middlewares/validate");
const {
  reviewCreateSchema,
  contactMessageSchema,
  newsletterSchema,
} = require("../validators/schemas");

function createEngagementRouter({ collections, auth }) {
  const router = express.Router();
  const {
    coverageCollection,
    reviewsCollection,
    bookingsCollection,
    usersCollection,
    contactsCollection,
    newsletterCollection,
  } = collections;
  const { verifyFirebaseToken, blockDemoMutations } = auth;

  router.get("/coverageAreas", async (req, res, next) => {
    try {
      const result = await coverageCollection.find().toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/usersReviews", async (req, res, next) => {
    try {
      const result = await reviewsCollection.find().sort({ date: -1 }).toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    "/usersReviews",
    verifyFirebaseToken,
    blockDemoMutations,
    validateBody(reviewCreateSchema),
    async (req, res, next) => {
      try {
        const { bookingId, ratings, review } = req.validatedBody;
        if (!ObjectId.isValid(bookingId)) {
          return res.status(400).send({ message: "Invalid bookingId" });
        }

        const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
        if (!booking) {
          return res.status(404).send({ message: "Booking not found" });
        }
        if (booking.userEmail !== req.decoded_email) {
          return res.status(403).send({ message: "Forbidden: Not your booking" });
        }
        if (booking.status !== "completed") {
          return res.status(400).send({ message: "You can only review completed bookings" });
        }

        const existingReview = await reviewsCollection.findOne({ bookingId });
        if (existingReview) {
          return res.status(409).send({ message: "You already reviewed this booking" });
        }

        const user = await usersCollection.findOne({ email: req.decoded_email });
        const doc = {
          bookingId,
          packageName: booking.packageName,
          userEmail: req.decoded_email,
          userName: user?.displayName || booking.userName || "Verified Client",
          user_photoURL: user?.photoURL || "https://i.ibb.co/5GzXkwq/user.png",
          ratings,
          review,
          date: new Date(),
        };

        const result = await reviewsCollection.insertOne(doc);
        await bookingsCollection.updateOne(
          { _id: new ObjectId(bookingId) },
          { $set: { reviewed: true } }
        );
        res.status(201).send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post("/contact", validateBody(contactMessageSchema), async (req, res, next) => {
    try {
      const result = await contactsCollection.insertOne({
        ...req.validatedBody,
        createdAt: new Date(),
      });
      res.status(201).send({ acknowledged: true, insertedId: result.insertedId });
    } catch (err) {
      next(err);
    }
  });

  router.post("/newsletter", validateBody(newsletterSchema), async (req, res, next) => {
    try {
      const { email } = req.validatedBody;
      const existing = await newsletterCollection.findOne({ email });
      if (existing) {
        return res.send({ acknowledged: true, alreadySubscribed: true, coupon: "STYLE01" });
      }
      await newsletterCollection.insertOne({ email, subscribedAt: new Date() });
      res.status(201).send({ acknowledged: true, alreadySubscribed: false, coupon: "STYLE01" });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createEngagementRouter };
