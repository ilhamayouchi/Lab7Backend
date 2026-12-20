// Transmet les erreurs des handlers async au middleware d'erreur (utile avec Express 4 comme avec Express 5).
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
