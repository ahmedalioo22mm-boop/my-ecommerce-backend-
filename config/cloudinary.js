/** @format */

import { v2 as cloudinary } from "cloudinary";
import pkg from "multer-storage-cloudinary";
const CloudinaryStorage = pkg.CloudinaryStorage || pkg.default || pkg;
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const productStorage = new CloudinaryStorage({
  cloudinary: { v2: cloudinary },
  params: {
    folder: "Ecommerce-products",
    allowed_formats: ["jpg", "png", "jpeg", "gif", "webp"],
  },
});

export const categoryStorage = new CloudinaryStorage({
  cloudinary: { v2: cloudinary },
  params: {
    folder: "Ecommerce-categories",
    allowed_formats: ["jpg", "png", "jpeg", "gif", "webp"],
  },
});

export const userStorage = new CloudinaryStorage({
  cloudinary: { v2: cloudinary },
  params: {
    folder: "Ecommerce-users",
    allowed_formats: ["jpg", "png", "jpeg", "gif", "webp"],
  },
});

export const storeStorage = new CloudinaryStorage({
  cloudinary: { v2: cloudinary },
  params: {
    folder: "Ecommerce-store",
    allowed_formats: ["jpg", "png", "jpeg", "gif", "webp"],
  },
});

export { cloudinary };
