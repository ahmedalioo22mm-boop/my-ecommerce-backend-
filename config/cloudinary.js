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


// import { v2 as cloudinary } from 'cloudinary';
// import { CloudinaryStorage } from 'multer-storage-cloudinary';
// import dotenv from 'dotenv';
// dotenv.config();

// cloudinary.config({
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//   api_key: process.env.CLOUDINARY_API_KEY,
//   api_secret: process.env.CLOUDINARY_API_SECRET
// });

// // Storage for Product Images with optimization
// export const productStorage = new CloudinaryStorage({
//   cloudinary: cloudinary,
//   params: {
//     folder: 'Ecommerce-products',
//     allowed_formats: ['jpg', 'png', 'jpeg', 'gif', 'webp'],
//     transformation: [
//         { width: 1200, crop: 'limit' }, // Resize to a max width of 1200px
//         { quality: 'auto:good' }       // Automatically apply good quality compression
//     ]
//   },
// });

// // Storage for Category Images with optimization
// export const categoryStorage = new CloudinaryStorage({
//   cloudinary: cloudinary,
//   params: {
//     folder: 'Ecommerce-categories',
//     allowed_formats: ['jpg', 'png', 'jpeg', 'gif', 'webp'],
//     transformation: [
//         { width: 800, crop: 'limit' }, // Resize to a max width of 800px
//         { quality: 'auto:good' }      // Automatically apply good quality compression
//     ]
//   },
// });

// export { cloudinary };
