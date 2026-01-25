/** @format */

import multer from "multer";
import {
  productStorage,
  categoryStorage,
  userStorage,
  storeStorage,
} from "../config/cloudinary.js";

export const uploadProduct = multer({
  storage: productStorage,
}).fields([
  { name: "coverImage", maxCount: 1 },
  { name: "images", maxCount: 8 },
]);

// إعداد رفع صور الأقسام
export const uploadCategory = multer({ storage: categoryStorage }).single(
  "image"
);
export const uploadUserAvatar = multer({ storage: userStorage }).single(
  "avatar"
);
export const uploadStoreLogo = multer({ storage: storeStorage }).single("logo");
