const express = require("express");
const { validateBody, validateObjectId } = require("../middlewares/validate");
const { userCreateSchema } = require("../validators/schemas");

function createUsersRouter({ collections, auth }) {
  const router = express.Router();
  const { usersCollection } = collections;
  const { verifyFirebaseToken, blockDemoMutations, requireAdmin } = auth;

  // Create user profile safely: authenticated & locked to role='user'
  router.post(
    "/",
    verifyFirebaseToken,
    blockDemoMutations,
    validateBody(userCreateSchema),
    async (req, res, next) => {
    try {
      const { email, displayName, photoURL } = req.validatedBody;
      if (email.toLowerCase() !== req.decoded_email.toLowerCase()) {
        return res.status(403).send({ message: "Forbidden: Email mismatch" });
      }

      const existUser = await usersCollection.findOne({ email: req.decoded_email });
      if (existUser) {
        return res.send({ message: "User already exists", user: existUser });
      }

      const newUser = {
        email: req.decoded_email,
        displayName,
        photoURL: photoURL || "",
        role: "user",
        status: "active",
        createdAt: new Date(),
      };

      const result = await usersCollection.insertOne(newUser);
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/", verifyFirebaseToken, requireAdmin, async (req, res, next) => {
    try {
      const result = await usersCollection.find().toArray();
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
      const user = await usersCollection.findOne({ email });
      res.send({
        role: user?.role || null,
        status: user?.status || null,
        isDemo: Boolean(req.isDemo),
      });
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
        const { ObjectId } = require("mongodb");
        const result = await usersCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: { role: "admin", updatedAt: new Date() } }
        );
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    "/decorator/:id",
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    validateObjectId("id"),
    async (req, res, next) => {
      try {
        const { ObjectId } = require("mongodb");
        const result = await usersCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: { role: "decorator", updatedAt: new Date() } }
        );
        res.send(result);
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
        const { ObjectId } = require("mongodb");
        const target = await usersCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!target) return res.status(404).send({ message: "User not found" });
        const nextStatus = target.status === "banned" ? "active" : "banned";
        const result = await usersCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: { status: nextStatus, updatedAt: new Date() } }
        );
        res.send({ ...result, status: nextStatus });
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
        const { ObjectId } = require("mongodb");
        const result = await usersCollection.deleteOne({ _id: new ObjectId(req.params.id) });
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

module.exports = { createUsersRouter };
