const rateLimit = require("express-rate-limit");

// Use the built-in safe IPv6 helper
const { ipKeyGenerator } = require("express-rate-limit");

const createLimiter = (maxRequests, message) => {
  return rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: maxRequests,
    message,
    //official helper handles IPv6 safely
    keyGenerator: (req, res) => ipKeyGenerator(req),
    standardHeaders: true,
    legacyHeaders: false,
  });
};

const uploadLimiter = createLimiter(
  20,
  "Too many uploads. Try again later."
);
const downloadLimiter = createLimiter(
  100,
  "Too many downloads. Try again later."
);
const genericLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please slow down.'
});

module.exports = { uploadLimiter, downloadLimiter, genericLimiter };
