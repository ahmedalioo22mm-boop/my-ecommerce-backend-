/** @format */

import express from "express";
import {
  createCategory,
  deleteAllCategory,
  deleteCategory,
  getAllCategory,
  getCategoryWithProducts,
  getSingleCategory,
  updateCategory,
} from "../controllers/category.controller.js";

import { uploadCategory } from "../middlewares/upload.js";
import { isAdmin } from "../middlewares/authorization.js";
import { authentication } from "../middlewares/authentication.js";

const router = express.Router();
router.post("/create",authentication, isAdmin,  uploadCategory, createCategory);
router.get("/", getAllCategory);
router.get("/:identifier/products", getCategoryWithProducts);
router.delete("/", deleteAllCategory);
router.delete("/:id", authentication, isAdmin, deleteCategory);
router.put("/:id", authentication, isAdmin, uploadCategory, updateCategory);
router.get("/:id", getSingleCategory);
export default router;


