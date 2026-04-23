/**
 * Request-validation middleware. Accepts Zod schemas keyed by
 * request target (body, params, query), parses each, and replaces
 * the corresponding req field with the parsed value so coercions
 * stick. Failures are forwarded as a VALIDATION_FAILED HttpError
 * carrying per-field details.
 */

const { HttpError, ErrorCodes } = require('../utils/errors');

const TARGETS = ['body', 'params', 'query'];

const validate = (schemas) => (req, res, next) => {
  for (const target of TARGETS) {
    const schema = schemas[target];
    if (!schema) continue;
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new HttpError(
          400,
          ErrorCodes.VALIDATION_FAILED,
          'Invalid request',
          details
        )
      );
    }
    req[target] = result.data;
  }
  next();
};

module.exports = { validate };
