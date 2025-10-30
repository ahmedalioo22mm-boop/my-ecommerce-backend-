/** @format */

import multer from "multer";
import {
  productStorage,
  categoryStorage,
  usserStorage,
} from "../config/cloudinary.js";

// نقوم بإنشاء multer وتحديد الحقول مباشرة هنا
export const uploadProduct = multer({
  storage: productStorage,
}).fields([
  { name: "coverImage", maxCount: 1 },
  { name: "images", maxCount: 8 },
]);

export const uploadCategory = multer({ storage: categoryStorage }).single(
  "image"
);

export const uploadUserAvatar = multer({ storage: usserStorage }).single(
  "avatar"
);
