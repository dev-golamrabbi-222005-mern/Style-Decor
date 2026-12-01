function createAuthMiddlewares({ collections, verifyIdToken }) {
  const verifyFirebaseToken = async (req, res, next) => {
    if (!verifyIdToken) {
      return res.status(503).send({
        message: "Authentication service unavailable: FB_SERVICE_KEY not configured on server.",
      });
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).send({ message: "Unauthorized: Missing Bearer token" });
    }

    try {
      const idToken = authHeader.split(" ")[1];
      const decodedToken = await verifyIdToken(idToken);
      if (!decodedToken?.email) {
        return res.status(401).send({ message: "Unauthorized: Token missing email claim" });
      }
      req.decoded_email = decodedToken.email;
      next();
    } catch {
      return res.status(401).send({ message: "Unauthorized: Invalid or expired token" });
    }
  };

  const requireAdmin = async (req, res, next) => {
    try {
      const user = await collections.usersCollection.findOne({ email: req.decoded_email });
      if (!user || user.role !== "admin") {
        return res.status(403).send({ message: "Forbidden: Admins only" });
      }
      if (user.status === "banned") {
        return res.status(403).send({ message: "Forbidden: Account suspended" });
      }
      req.currentUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };

  const requireDecoratorOrAdmin = async (req, res, next) => {
    try {
      const user = await collections.usersCollection.findOne({ email: req.decoded_email });
      const decorator = await collections.decoratorsCollection.findOne({
        email: req.decoded_email,
      });

      const isAllowed =
        user?.role === "admin" ||
        user?.role === "decorator" ||
        decorator?.role === "decorator";

      if (!isAllowed) {
        return res.status(403).send({ message: "Forbidden: Decorators or Admins only" });
      }
      if (user?.status === "banned" || decorator?.status === "banned") {
        return res.status(403).send({ message: "Forbidden: Account suspended" });
      }
      req.currentUser = user;
      req.currentDecorator = decorator;
      next();
    } catch (err) {
      next(err);
    }
  };

  return { verifyFirebaseToken, requireAdmin, requireDecoratorOrAdmin };
}

module.exports = { createAuthMiddlewares };
