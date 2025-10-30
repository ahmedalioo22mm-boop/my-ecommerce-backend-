/** @format */

import express from "express";
import {
  deleteAllUsers,
  deleteUser,
  getAllUsers,
  getUser,
  updateUser,
  addToCart,
} from "../controllers/user.controller.js";
import { authentication } from "../middlewares/authentication.js";
import { isOwnerOrAdmin } from "../middlewares/isOwnerOrAdmin.js";
import { uploadUserAvatar } from "../middlewares/upload.js";
import { isAdmin } from "../middlewares/authorization.js";

const router = express.Router();
router.delete("/", deleteAllUsers);
router.get("/", authentication, isAdmin, getAllUsers);
router.post("/cart", authentication, addToCart);
router.get("/:userid", authentication, isOwnerOrAdmin, getUser);
router.put("/:userid", authentication,isOwnerOrAdmin, uploadUserAvatar, updateUser);
router.delete("/:userid", authentication,isOwnerOrAdmin,  deleteUser);

export default router;

