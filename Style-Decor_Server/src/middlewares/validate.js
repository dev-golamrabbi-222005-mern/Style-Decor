const { ObjectId } = require("mongodb");

function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).send({
        message: "Validation failed",
        errors: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      });
    }
    req.validatedBody = parsed.data;
    next();
  };
}

function validateObjectId(paramName = "id") {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!ObjectId.isValid(value)) {
      return res.status(400).send({ message: `Invalid ${paramName} format` });
    }
    next();
  };
}

module.exports = { validateBody, validateObjectId };
