const express = require("express");
const { ObjectId } = require("mongodb");
const { validateBody, validateObjectId } = require("../middlewares/validate");
const {
  decoratorApplySchema,
  decoratorStatusSchema,
  decoratorAvailabilitySchema,
} = require("../validators/schemas");

function createDecoratorsRouter({ collections, auth }) {
  const router = express.Router();
  const { decoratorsCollection, usersCollection } = collections;
  const { verifyFirebaseToken, blockDemoMutations, requireAdmin, requireDecoratorOrAdmin } = auth;

  router.post(
    "/",
    verifyFirebaseToken,
    blockDemoMutations,
    validateBody(decoratorApplySchema),
    async (req, res, next) => {
      try {
        const { email, displayName, photoURL, experience, specialty } = req.validatedBody;
        if (email.toLowerCase() !== req.decoded_email.toLowerCase()) {
          return res.status(403).send({ message: "Forbidden: Email mismatch" });
        }

        const existing = await decoratorsCollection.findOne({ email: req.decoded_email });
        if (existing) {
          return res.status(409).send({ message: "Decorator application already exists" });
        }

        const application = {
          email: req.decoded_email,
          displayName,
          photoURL: photoURL || "",
          experience,
          specialty: specialty || "Event & Interior Styling",
          role: "user",
          status: "pending",
          applicationStatus: "pending",
          appliedAt: new Date(),
        };

        // Ensure user record also exists in usersCollection with base role 'user'
        const existingUser = await usersCollection.findOne({ email: req.decoded_email });
        if (!existingUser) {
          await usersCollection.insertOne({
            email: req.decoded_email,
            displayName,
            photoURL: photoURL || "",
            role: "user",
            status: "active",
            createdAt: new Date(),
          });
        }

        const result = await decoratorsCollection.insertOne(application);
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.get("/", verifyFirebaseToken, requireAdmin, async (req, res, next) => {
    try {
      const query = {};
      if (req.query.status) {
        query.status = req.query.status;
      }
      const result = await decoratorsCollection.find(query).toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  // Public endpoint for home showcase: excludes private email addresses
  router.get("/top", async (req, res, next) => {
    try {
      const result = await decoratorsCollection
        .find(
          { applicationStatus: "approved" },
          {
            projection: {
              displayName: 1,
              photoURL: 1,
              experience: 1,
              specialty: 1,
              status: 1,
            },
          }
        )
        .sort({ experience: -1 })
        .limit(3)
        .toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/role", verifyFirebaseToken, async (req, res, next) => {
    try {
      const email = req.query.email;
      if (!email || email !== req.decoded_email) {
        return res.status(403).send({ message: "Forbidden" });
      }
      const decorator = await decoratorsCollection.findOne({ email });
      if (!decorator) {
        return res.status(404).send({ message: "Decorator not found" });
      }
      res.send({ role: decorator.role, isDemo: Boolean(req.isDemo) });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    "/admin/:id",
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    validateObjectId("id"),
    async (req, res, next) => {
      try {
        const decorator = await decoratorsCollection.findOne({
          _id: new ObjectId(req.params.id),
        });
        if (!decorator) return res.status(404).send({ message: "Decorator not found" });

        const decoratorResult = await decoratorsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: { role: "admin" } }
        );
        const userResult = await usersCollection.updateOne(
          { email: decorator.email },
          { $set: { role: "admin" } }
        );

        res.send({
          modifiedCount: decoratorResult.modifiedCount + userResult.modifiedCount,
          decoratorResult,
          userResult,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/status/:id",
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    validateObjectId("id"),
    validateBody(decoratorStatusSchema),
    async (req, res, next) => {
      try {
        const { applicationStatus } = req.validatedBody;
        const decorator = await decoratorsCollection.findOne({
          _id: new ObjectId(req.params.id),
        });
        if (!decorator) return res.status(404).send({ message: "Decorator not found" });

        const targetRole = applicationStatus === "approved" ? "decorator" : "user";
        const decoratorResult = await decoratorsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          {
            $set: {
              applicationStatus,
              role: targetRole,
              status: applicationStatus === "approved" ? "available" : "inactive",
            },
          }
        );

        const userResult = await usersCollection.updateOne(
          { email: decorator.email },
          {
            $set: {
              role: targetRole,
              status: applicationStatus === "approved" ? "active" : "inactive",
            },
          }
        );

        res.send({ decoratorResult, userResult, acknowledged: true });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/ban/:id",
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    validateObjectId("id"),
    async (req, res, next) => {
      try {
        const decorator = await decoratorsCollection.findOne({
          _id: new ObjectId(req.params.id),
        });
        if (!decorator) return res.status(404).send({ message: "Decorator not found" });

        const decoratorResult = await decoratorsCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: { status: "banned" } }
        );
        const userResult = await usersCollection.updateOne(
          { email: decorator.email },
          { $set: { status: "banned" } }
        );

        res.send({
          modifiedCount: decoratorResult.modifiedCount + userResult.modifiedCount,
          decoratorResult,
          userResult,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/status-update-by-email/:email",
    verifyFirebaseToken,
    blockDemoMutations,
    requireDecoratorOrAdmin,
    validateBody(decoratorAvailabilitySchema),
    async (req, res, next) => {
      try {
        const targetEmail = req.params.email;
        if (req.currentUser?.role !== "admin" && targetEmail !== req.decoded_email) {
          return res.status(403).send({ message: "Forbidden: Cannot update another decorator" });
        }
        const result = await decoratorsCollection.updateOne(
          { email: targetEmail },
          { $set: { status: req.validatedBody.status } }
        );
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    "/:id",
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    validateObjectId("id"),
    async (req, res, next) => {
      try {
        const decorator = await decoratorsCollection.findOne({
          _id: new ObjectId(req.params.id),
        });
        if (!decorator) return res.status(404).send({ message: "Decorator not found" });

        const decoratorResult = await decoratorsCollection.deleteOne({
          _id: new ObjectId(req.params.id),
        });
        const userResult = await usersCollection.updateOne(
          { email: decorator.email },
          { $set: { role: "user" } }
        );

        res.send({
          deletedCount: decoratorResult.deletedCount,
          decoratorResult,
          userResult,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

module.exports = { createDecoratorsRouter };
