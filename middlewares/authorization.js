/** @format */

// authorization إذن
export const authorization = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(
        new Error("Authentication error: User data is missing.", { cause: 401 })
      );
    }

    if (roles.includes(req.user.role)) {
      return next();
    } else {
      return next(
        new Error(
          "Authorization error: You do not have permission to perform this action.",
          { cause: 403 }
        )
      );
    }
  };
};
export const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new Error('Forbidden: This action requires admin privileges.', { cause: 403 }));
  }
  next();
};
// authorization إذن
