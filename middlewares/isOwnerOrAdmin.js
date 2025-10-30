/** @format */

export const isOwnerOrAdmin  = async (req, res, next) => {
  const {userid}  = req.params;
  // Convert both to string for safe comparison
  if (String(userid) !== String(req.user.id) && req.user.role !== "admin") {
    return next(new Error("Access denied.", { cause: 403 }));
  }
  next();
};

