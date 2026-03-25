const Joi = require('joi');

// Middleware factory: validates req[source] against a Joi schema.
// Strips unknown fields and returns 400 with details on failure.
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(d => d.message),
      });
    }
    req[source] = value; // Replace with sanitized + coerced value
    next();
  };
};

module.exports = { validate, Joi };
