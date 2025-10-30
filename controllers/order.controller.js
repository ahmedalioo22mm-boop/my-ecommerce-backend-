/** @format */

import mongoose from "mongoose";
import Order from "../models/Order.model.js";
import User from "../models/User.model.js";
import Product from "../models/Product.model.js";
import { nanoid } from "nanoid";
import {
  ORDER_STATUS,
  TAX_RATE,
  SHIPPING_PRICE,
  FREE_SHIPPING_THRESHOLD,
} from "../config/constants.js";
import sendEmail from "../config/email.js";
import {
  getOrderConfirmationHtml,
  getOrderStatusUpdateHtml,
} from "../utils/emailTemplates.js";

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
export const createOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  let user;
  try {
    const { shippingAddress, paymentMethod } = req.body;
    const userId = req.user._id; // Assuming auth middleware sets req.user

    // 1. Find user and get their cart with product details
    user = await User.findById(userId)
      .populate("cartItems.product")
      .session(session);

    if (!user || !user.cartItems || user.cartItems.length === 0) {
      await session.abortTransaction();
      session.endSession();
      return next(new Error("Your cart is empty.", { cause: 400 }));
    }

    let itemsPrice = 0;
    const orderItems = [];

    // 2. Check stock for every item and calculate price
    for (const item of user.cartItems) {
      const product = item.product;
      const quantity = item.quantity;

      if (product.stock < quantity) {
        await session.abortTransaction();
        session.endSession();
        return next(
          new Error(
            `Not enough stock for ${product.title}. Only ${product.stock} left.`,
            { cause: 400 }
          )
        );
      }

      itemsPrice += product.price * quantity;
      orderItems.push({
        title: product.title,
        quantity: quantity,
        coverImage: product.coverImage.url, // Save only the URL string
        price: product.price,
        product: product._id,
      });
    }

    // 3. Calculate final prices
    const shippingPrice =
      itemsPrice > FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_PRICE;
    const taxPrice = Number((TAX_RATE * itemsPrice).toFixed(2));
    const totalPrice = (itemsPrice + shippingPrice + taxPrice).toFixed(2);

    // 4. Create the order
    const orderArr = await Order.create(
      [
        {
          orderId: nanoid(10),
          user: userId,
          orderItems,
          shippingAddress,
          paymentMethod,
          itemsPrice,
          taxPrice,
          shippingPrice,
          totalPrice,
          orderStatus: ORDER_STATUS.PROCESSING,
        },
      ],
      { session }
    );
    let order = orderArr[0];

    // 5. Decrease product stock
    for (const item of user.cartItems) {
      await Product.findByIdAndUpdate(
        item.product._id,
        {
          $inc: { stock: -item.quantity },
        },
        { session }
      );
    }

    // 6. Clear user's cart
    user.cartItems = [];
    await user.save({ session, validateBeforeSave: false });

    await session.commitTransaction();
    session.endSession();

    // 7. Send order confirmation email (outside of transaction)
    try {
      order.user = { name: user.name, email: user.email }; // Attach user details for email
      const htmlContent = getOrderConfirmationHtml(order);
      await sendEmail({
        to: user.email,
        subject: `Your Order #${order.orderId} is Confirmed!`,
        html: htmlContent,
      });
    } catch (emailError) {
      console.error("Failed to send confirmation email:", emailError);
      // Do not block the response for email failure
    }

    res.status(201).json({
      success: true,
      message: "Order created successfully!",
      order,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// --- Other functions to be implemented later ---

export const getUserOrders = async (req, res, next) => {
  try {
    const userId = req.user._id; // from authentication middleware

    const orders = await Order.find({ user: userId })
      .populate("orderItems.product", "title price coverImage")
      .sort({ createdAt: -1 });

    if (!orders || orders.length === 0) {
      return res.status(200).json({
        success: true,
        message: "You have no orders yet.",
        data: [],
      });
    }

    res.status(200).json({
      success: true,
      message: "Orders fetched successfully.",
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};
export const getOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate("user", "name email")
      .populate("orderItems.product", "title price coverImage");

    if (!order) {
      return next(new Error("Order not found.", { cause: 404 }));
    }

    // Security check: Ensure user is admin or the owner of the order
    if (
      req.user.role !== "admin" &&
      order.user._id.toString() !== req.user._id.toString()
    ) {
      return next(
        new Error("Not authorized to view this order.", { cause: 403 })
      );
    }

    res.status(200).json({
      success: true,
      message: "Order fetched successfully.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};
export const getAllOrders = async (req, res, next) => {
  try {
    // This is an admin-only action, protected by middleware in the route.
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "All orders fetched successfully.",
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!status) {
      return next(new Error("Status field is required.", { cause: 400 }));
    }

    // Validate the status against the allowed values from constants
    const validStatuses = Object.values(ORDER_STATUS);
    if (!validStatuses.includes(status)) {
      return next(
        new Error(
          `Invalid status. Must be one of: ${validStatuses.join(", ")}`
        ),
        { cause: 400 }
      );
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      orderId,
      { orderStatus: status },
      { new: true, runValidators: true }
    ).populate("user", "name email");

    if (!updatedOrder) {
      return next(new Error("Order not found.", { cause: 404 }));
    }

    // Send status update email
    try {
      const htmlContent = getOrderStatusUpdateHtml(updatedOrder);
      await sendEmail({
        to: updatedOrder.user.email,
        subject: `Your Order Status: ${updatedOrder.orderStatus}`,
        html: htmlContent,
      });
    } catch (emailError) {
      console.error("Failed to send status update email:", emailError);
      // Do not block the response for email failure
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}.`,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};
