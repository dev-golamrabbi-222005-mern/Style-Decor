const express = require("express");

function createAnalyticsRouter({ collections, auth }) {
  const router = express.Router();
  const {
    usersCollection,
    decoratorsCollection,
    coverageCollection,
    servicesCollection,
    packagesCollection,
    bookingsCollection,
    paymentsCollection,
    reviewsCollection,
  } = collections;
  const { verifyFirebaseToken, requireAdmin } = auth;

  // Now strictly protected with Admin RBAC
  router.get("/revenue-stats", verifyFirebaseToken, requireAdmin, async (req, res, next) => {
    try {
      const revenueHistory = await paymentsCollection
        .aggregate([
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt" } },
              total: { $sum: { $toDouble: "$amount" } },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { date: "$_id", amount: "$total", _id: 0 } },
        ])
        .toArray();

      const serviceDemand = await bookingsCollection
        .aggregate([
          { $group: { _id: "$packageName", count: { $sum: 1 } } },
          { $project: { name: "$_id", bookings: "$count", _id: 0 } },
        ])
        .toArray();

      const totalRevenue = revenueHistory.reduce((sum, item) => sum + (item.amount || 0), 0);
      const totalBookings = await bookingsCollection.estimatedDocumentCount();

      // Compute real period-over-period revenue trend when >=2 days exist
      let growthRate = "0%";
      if (revenueHistory.length >= 2) {
        const prev = revenueHistory[revenueHistory.length - 2].amount || 0;
        const curr = revenueHistory[revenueHistory.length - 1].amount || 0;
        if (prev > 0) {
          const pct = (((curr - prev) / prev) * 100).toFixed(1);
          growthRate = `${Number(pct) >= 0 ? "+" : ""}${pct}%`;
        }
      }

      res.send({
        revenueHistory,
        serviceDemand,
        totalRevenue,
        totalBookings,
        growthRate,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get("/dashboard-stats", verifyFirebaseToken, async (req, res, next) => {
    try {
      const email = req.decoded_email;
      const user = await usersCollection.findOne({ email });
      let role = user?.role;

      if (!role) {
        const decorator = await decoratorsCollection.findOne({ email });
        role = decorator?.role || "user";
      }

      if (role === "admin") {
        const activeUsersCount = await usersCollection.countDocuments({
          role: "user",
          status: "active",
        });
        const adminsCount = await usersCollection.countDocuments({ role: "admin" });
        const approvedDecoratorsCount = await decoratorsCollection.countDocuments({
          applicationStatus: "approved",
        });
        const packages = await packagesCollection.estimatedDocumentCount();
        const services = await servicesCollection.estimatedDocumentCount();
        const userDistribution = [
          { name: "User", value: activeUsersCount },
          { name: "Admin", value: adminsCount },
          { name: "Decorator", value: approvedDecoratorsCount },
        ];
        const coverageAreas = await coverageCollection.find().toArray();

        return res.send({
          users: activeUsersCount + adminsCount + approvedDecoratorsCount,
          decorators: approvedDecoratorsCount,
          userDistribution,
          packages,
          services,
          coverageAreas,
          isDemo: Boolean(req.isDemo),
        });
      }

      if (role === "decorator") {
        const query = { decoratorEmail: email };
        const myJobs = await bookingsCollection.countDocuments(query);
        const completed = await bookingsCollection.countDocuments({
          ...query,
          status: "completed",
        });
        const pending = await bookingsCollection.countDocuments({
          ...query,
          status: "decorator-assigned",
        });

        const reviews = await reviewsCollection.find().toArray();
        const avgRating = reviews.length
          ? (reviews.reduce((s, r) => s + Number(r.ratings || 0), 0) / reviews.length).toFixed(1)
          : "5.0";

        return res.send({
          role: "decorator",
          myJobs,
          completed,
          pending,
          avgRating,
          isDemo: Boolean(req.isDemo),
        });
      }

      const myBookings = await bookingsCollection.countDocuments({ userEmail: email });
      const totalSpent = await paymentsCollection
        .aggregate([
          { $match: { customerEmail: email } },
          { $group: { _id: null, total: { $sum: { $toDouble: "$amount" } } } },
        ])
        .toArray();

      return res.send({
        role,
        myBookings,
        spent: totalSpent[0]?.total || 0,
        status: user?.status || "active",
        isDemo: Boolean(req.isDemo),
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createAnalyticsRouter };
