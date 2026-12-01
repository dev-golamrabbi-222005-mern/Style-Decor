const express = require("express");
const { ObjectId } = require("mongodb");
const { validateBody } = require("../middlewares/validate");
const { checkoutSessionSchema } = require("../validators/schemas");
const { generateTrackingId } = require("../services/trackingId");

function createPaymentsRouter({ collections, auth, stripeClient, env }) {
  const router = express.Router();
  const { bookingsCollection, paymentsCollection, usersCollection } = collections;
  const { verifyFirebaseToken, blockDemoMutations } = auth;

  async function finalizePaidSession(session) {
    const transactionId = session.payment_intent || session.id;
    const paymentExist = await paymentsCollection.findOne({ transactionId });
    if (paymentExist) {
      return {
        alreadyExists: true,
        transactionId: paymentExist.transactionId,
        trackingId: paymentExist.trackingId,
      };
    }

    const bookingId = session.metadata?.parcelId;
    if (!bookingId || !ObjectId.isValid(bookingId)) {
      throw new Error("Invalid booking metadata in Stripe session");
    }

    const trackingId = generateTrackingId();
    const modifyBooking = await bookingsCollection.updateOne(
      { _id: new ObjectId(bookingId) },
      {
        $set: {
          status: "paymentDone",
          paymentStatus: "Paid",
          trackingId,
          paidAt: new Date(),
          updatedAt: new Date(),
        },
      }
    );

    const paymentInfo = {
      amount: (session.amount_total || 0) / 100,
      currency: session.currency || "usd",
      customerEmail: session.customer_email,
      bookingId,
      packageName: session.metadata?.parcelName || "Style Decor Package",
      transactionId,
      paymentStatus: session.payment_status,
      trackingId,
      paidAt: new Date(),
    };

    const paymentResult = await paymentsCollection.insertOne(paymentInfo);
    return {
      alreadyExists: false,
      modifyBooking,
      trackingId,
      transactionId,
      paymentInfo: paymentResult,
    };
  }

  router.post(
    "/StyleDecor-checkout-session",
    verifyFirebaseToken,
    blockDemoMutations,
    validateBody(checkoutSessionSchema),
    async (req, res, next) => {
      try {
        const { bookingId } = req.validatedBody;
        if (!ObjectId.isValid(bookingId)) {
          return res.status(400).send({ message: "Invalid bookingId" });
        }

        const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
        if (!booking) {
          return res.status(404).send({ message: "Booking not found" });
        }

        if (booking.userEmail !== req.decoded_email) {
          return res.status(403).send({ message: "Forbidden: Cannot pay for another user's booking" });
        }

        if (booking.paymentStatus === "Paid") {
          return res.status(409).send({ message: "Booking is already paid" });
        }

        // Authoritative price derived exclusively from DB booking record
        const unitAmount = Math.round(Number(booking.price) * 100);
        if (!Number.isFinite(unitAmount) || unitAmount <= 0) {
          return res.status(400).send({ message: "Invalid booking price in database" });
        }

        const session = await stripeClient.checkout.sessions.create({
          line_items: [
            {
              price_data: {
                currency: "USD",
                unit_amount: unitAmount,
                product_data: {
                  name: booking.packageName,
                },
              },
              quantity: 1,
            },
          ],
          customer_email: req.decoded_email,
          mode: "payment",
          metadata: {
            parcelId: String(booking._id),
            parcelName: booking.packageName,
          },
          success_url: `${env.SITE_DOMAIN}/dashboard/payment-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${env.SITE_DOMAIN}/dashboard/payment-cancelled`,
        });

        res.send({ url: session.url });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/verify-payment-success",
    verifyFirebaseToken,
    blockDemoMutations,
    async (req, res, next) => {
    try {
      const sessionId = req.query.session_id;
      if (!sessionId) {
        return res.status(400).send({ success: false, message: "Session ID is required" });
      }

      const session = await stripeClient.checkout.sessions.retrieve(sessionId);
      if (session.customer_email && session.customer_email !== req.decoded_email) {
        const user = await usersCollection.findOne({ email: req.decoded_email });
        if (user?.role !== "admin") {
          return res.status(403).send({ success: false, message: "Forbidden" });
        }
      }

      if (session.payment_status !== "paid") {
        return res.send({
          success: false,
          message: "Payment not completed",
          paymentStatus: session.payment_status,
        });
      }

      const outcome = await finalizePaidSession(session);
      return res.send({
        success: true,
        message: outcome.alreadyExists ? "already exists" : "verified",
        ...outcome,
      });
    } catch (err) {
      next(err);
    }
  });

  // Stripe Webhook handler (mounted with express.raw in app.js)
  async function webhookHandler(req, res, next) {
    try {
      let event;
      if (env.STRIPE_WEBHOOK_SECRET) {
        const sig = req.headers["stripe-signature"];
        event = stripeClient.webhooks.constructEvent(req.body, sig, env.STRIPE_WEBHOOK_SECRET);
      } else {
        event = typeof req.body === "string" || Buffer.isBuffer(req.body)
          ? JSON.parse(req.body.toString("utf8"))
          : req.body;
      }

      if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        if (session.payment_status === "paid") {
          await finalizePaidSession(session);
        }
      }
      res.send({ received: true });
    } catch (err) {
      err.statusCode = 400;
      next(err);
    }
  }

  router.get("/payments", verifyFirebaseToken, async (req, res, next) => {
    try {
      const email = req.query.email;
      const user = await usersCollection.findOne({ email: req.decoded_email });
      const isAdmin = user?.role === "admin";

      const query = {};
      if (email) {
        if (email !== req.decoded_email && !isAdmin) {
          return res.status(403).send({ message: "Forbidden Access" });
        }
        query.customerEmail = email;
      } else if (!isAdmin) {
        return res.status(403).send({ message: "Forbidden Access: Admin required" });
      }

      const result = await paymentsCollection.find(query).sort({ paidAt: -1 }).toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  return { router, webhookHandler };
}

module.exports = { createPaymentsRouter };
