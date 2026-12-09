const { sendError } = require('../utils/response');

function validate(schema, target = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues
        .map((issue) => `${issue.path.join('.') || target}: ${issue.message}`)
        .join('; ');
      return sendError(res, `Validation failed: ${details}`, 400);
    }
    req[target] = result.data;
    return next();
  };
}

module.exports = validate;
