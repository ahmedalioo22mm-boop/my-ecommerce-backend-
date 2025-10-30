/** @format */

import express from "express";
import {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/order.controller.js";
// Corrected import name from 'isAuthenticated' to 'authentication'
import { authentication } from "../middlewares/authentication.js";
import { isAdmin } from "../middlewares/authorization.js";

const router = express.Router();

// Using the correct 'authentication' middleware
router.post("/create", authentication, createOrder);

router.get("/my-orders", authentication, getUserOrders);

router.get("/", authentication, isAdmin, getAllOrders);

router.get("/:orderId", authentication, getOrderById);

router.put("/:orderId/status", authentication, isAdmin, updateOrderStatus);

export default router;