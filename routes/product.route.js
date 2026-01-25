/** @format */

import express from "express";
import {
  createProduct,
  createProductReview,
  deleteProduct,
  deleteProductImage,
  deleteProductReview,
  getAllProducts,
  getDashboardStats,
  getFeaturedProducts,
  getOnSaleProducts,
  getProductById,
  searchProduct,
  updateProduct,
  updateProductReview,
} from "../controllers/product.controller.js";
import { uploadProduct } from "../middlewares/upload.js";
import { authentication } from "../middlewares/authentication.js";
import { authorization } from "../middlewares/authorization.js";
import { isOwnerOrAdmin } from "../middlewares/isOwnerOrAdmin.js";

const router = express.Router();

/*
 * ======================================================
 *                 Public Routes (عام)
 * ======================================================
 */
// هذه المسارات متاحة للجميع
router.get("/", getAllProducts);
router.get("/featured", getFeaturedProducts); // <-- تم نقله للأعلى
router.get("/sale", getOnSaleProducts); // <-- تم نقله للأعلى
router.get("/search", searchProduct);

/*
 * ======================================================
 *           Protected Routes (محمية للمستخدمين)
 * ======================================================
 */

// يجب أن يكون المستخدم مسجلاً ليقوم بهذه الإجراءات

// IMPORTANT: Static routes must be defined before dynamic routes.
// The `/create` route must come before the `/:productId` route.
router.get("/stats", authentication, authorization("admin"), getDashboardStats);
router.post(
  "/create",
  authentication,
  authorization("admin"), // فقط المدير يمكنه إنشاء منتجات
  uploadProduct,
  createProduct
);

router.post("/:productId", authentication, createProductReview);
router.put("/:productId/:reviewId", authentication, updateProductReview); // PUT مناسب أكثر للتحديث الكامل للـ review
router.delete("/:productId/:reviewId", authentication, deleteProductReview);

router.delete("/:id", authentication, isOwnerOrAdmin, deleteProduct);
router.patch(
  "/:id",
  authentication,
  isOwnerOrAdmin,
  uploadProduct,
  updateProduct
);
router.delete(
  "/:productId/:imageId",
  authentication,
  authorization("admin"), // فقط المدير يمكنه حذف صور
  deleteProductImage
);

router.get("/:id", getProductById);

export default router;
