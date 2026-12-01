const DEFAULT_DEMO_EMAILS = [
  "demouser.styledecor@gmail.com",
  "demodecorator.styledecor@gmail.com",
  "demoadmin.styledecor@gmail.com",
];

function createAuthMiddlewares({ collections, verifyIdToken, demoEmails = DEFAULT_DEMO_EMAILS }) {
  const demoEmailSet = new Set(demoEmails.map((e) => String(e).trim().toLowerCase()));

  const isDemoEmail = (email) => Boolean(email && demoEmailSet.has(email.trim().toLowerCase()));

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
      req.isDemo = isDemoEmail(decodedToken.email);
      next();
    } catch {
      return res.status(401).send({ message: "Unauthorized: Invalid or expired token" });
    }
  };

  const blockDemoMutations = (req, res, next) => {
    if (req.isDemo || isDemoEmail(req.decoded_email)) {
      return res.status(403).send({
        message:
          "Demo mode is read-only. Create a personal account to perform live changes.",
        code: "DEMO_READ_ONLY",
      });
    }
    next();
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

  return {
    verifyFirebaseToken,
    blockDemoMutations,
    requireAdmin,
    requireDecoratorOrAdmin,
  };
}

module.exports = { createAuthMiddlewares, DEFAULT_DEMO_EMAILS };
