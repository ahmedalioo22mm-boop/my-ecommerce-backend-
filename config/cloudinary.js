import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import dotenv from 'dotenv';
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export const productStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'Ecommerce-products', // اسم المجلد الذي سيتم حفظ الصور فيه على Cloudinary
    allowed_formats: ['jpg', 'png', 'jpeg', 'gif', 'webp']
  },
});

export const categoryStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'Ecommerce-categories', // اسم المجلد الذي سيتم حفظ الصور فيه على Cloudinary
    allowed_formats: ['jpg', 'png', 'jpeg', 'gif', 'webp']
  },
});
export const usserStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'Ecommerce-usser', 
    allowed_formats: ['jpg', 'png', 'jpeg', 'gif', 'webp']
  },
});
export { cloudinary };

