const express = require("express");
const { ObjectId } = require("mongodb");
const { validateBody, validateObjectId } = require("../middlewares/validate");
const { serviceCreateSchema } = require("../validators/schemas");

function createCatalogRouter({ collections, auth }) {
  const router = express.Router();
  const { servicesCollection, packagesCollection } = collections;
  const { verifyFirebaseToken, blockDemoMutations, requireAdmin } = auth;

  router.get("/services", async (req, res, next) => {
    try {
      const result = await servicesCollection.find().toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    "/services",
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    validateBody(serviceCreateSchema),
    async (req, res, next) => {
      try {
        const service = {
          ...req.validatedBody,
          createdByEmail: req.decoded_email,
          createdAt: new Date(),
        };
        const result = await servicesCollection.insertOne(service);
        res.send(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.get("/packages", async (req, res, next) => {
    try {
      const serviceName = req.query.service;
      const query = serviceName ? { parent_service: serviceName } : {};
      const result = await packagesCollection.find(query).toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/packages/:id", validateObjectId("id"), async (req, res, next) => {
    try {
      const pkg = await packagesCollection.findOne({ _id: new ObjectId(req.params.id) });
      if (!pkg) return res.status(404).send({ message: "Package not found" });
      res.send(pkg);
    } catch (err) {
      next(err);
    }
  });

  router.get("/popular-packages", async (req, res, next) => {
    try {
      const total = await packagesCollection.estimatedDocumentCount();
      const skipCount = total > 6 ? Math.max(0, total - 6) : 0;
      const result = await packagesCollection.find().skip(skipCount).limit(6).toArray();
      res.send(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createCatalogRouter };
