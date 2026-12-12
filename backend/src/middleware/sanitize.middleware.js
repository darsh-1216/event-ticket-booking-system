const isUnsafeKey = (key) => key.startsWith('$') || key.includes('.');

const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (isUnsafeKey(key)) {
        delete value[key];
      } else {
        value[key] = sanitizeValue(value[key]);
      }
    }
  }

  return value;
};

/**
 * Strips MongoDB operator keys ($...) and dotted paths from incoming payloads
 * to protect against NoSQL query-operator injection.
 */
const sanitizeInput = (req, _res, next) => {
  if (req.body) {
    sanitizeValue(req.body);
  }
  if (req.params) {
    sanitizeValue(req.params);
  }
  if (req.query) {
    sanitizeValue(req.query);
  }
  next();
};

export default sanitizeInput;

