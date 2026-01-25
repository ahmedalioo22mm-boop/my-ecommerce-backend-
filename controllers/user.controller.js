/** @format */
import mongoose from "mongoose";
import User from "../models/User.model.js";
import bcrypt from "bcryptjs";
import { cloudinary } from "../config/cloudinary.js";

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password");

    res.status(200).json({
      message: "Users fetched successfully",
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const { userid } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userid)) {
      return next(new Error("Invalid User ID format.", { cause: 400 }));
    }
    const user = await User.findById(userid).select("-password");
    if (!user) {
      return next(new Error("User not found.", { cause: 404 }));
    }

    res.status(200).json({
      message: "User fetched successfully.",
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { userid } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userid)) {
      return next(new Error("Invalid User ID format.", { cause: 400 }));
    }

    const user = await User.findById(userid);
    if (!user) {
      return next(new Error("User not found.", { cause: 404 }));
    }

    // Handle new avatar upload
    if (req.file) {
      // If there's an old avatar, delete it from Cloudinary
      if (user.avatar && user.avatar.public_id) {
        await cloudinary.uploader.destroy(user.avatar.public_id);
      }

      // After library updates, the req.file object structure from Cloudinary has changed.
      const public_id = `${req.file.asset_folder}/${req.file.display_name}`;
      user.avatar = {
        url: req.file.secure_url,
        public_id: public_id,
      };
    }

    // Update other allowed fields
    if (req.body.name) user.name = req.body.name;
    if (req.body.email) user.email = req.body.email;

    // If a new password is provided, verify current password and update
    if (req.body.newPassword) {
      if (!req.body.currentPassword) {
        return next(
          new Error("Current password is required to change password.", {
            cause: 400,
          })
        );
      }
      const isMatch = await bcrypt.compare(
        req.body.currentPassword,
        user.password
      );
      if (!isMatch) {
        return next(
          new Error("Current password is incorrect.", { cause: 400 })
        );
      }
      if (req.body.newPassword.length < 6) {
        return next(
          new Error("New password must be at least 6 characters long.", {
            cause: 400,
          })
        );
      }
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.newPassword, salt);
    }

    const updatedUser = await user.save();

    // Create a user object to send back without the password
    const userToReturn = updatedUser.toObject();
    delete userToReturn.password;

    res.status(200).json({
      message: "User updated successfully.",
      success: true,
      data: userToReturn,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern && error.keyPattern.email) {
      return next(new Error("This email is already in use.", { cause: 400 }));
    }
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { userid } = req.params;

    // الخطوة 1: ابحث عن المستخدم أولاً للحصول على تفاصيله
    const user = await User.findById(userid);

    if (!user) {
      return next(new Error("User not found", { cause: 404 }));
    }

    // الخطوة 2: إذا كان لدى المستخدم صورة، احذفها من Cloudinary
    if (user.avatar && user.avatar.public_id) {
      await cloudinary.uploader.destroy(user.avatar.public_id);
    }

    // الخطوة 3: الآن، احذف المستخدم من قاعدة البيانات
    await User.findByIdAndDelete(userid);

    res.status(200).json({
      message: "User and associated avatar deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const userId = req.user._id; // from authentication middleware

    if (!productId || !quantity || quantity < 1) {
      return next(
        new Error("Product ID and a valid quantity are required.", {
          cause: 400,
        })
      );
    }

    // 1. Find the user and the product
    const user = await User.findById(userId);
    const product = await mongoose.model("Product").findById(productId);

    if (!user) {
      return next(new Error("User not found.", { cause: 404 }));
    }
    if (!product) {
      return next(new Error("Product not found.", { cause: 404 }));
    }

    // 2. Check if product is in stock
    if (product.stock < quantity) {
      return next(
        new Error(`Not enough stock. Only ${product.stock} items left.`, {
          cause: 400,
        })
      );
    }

    // 3. Check if the product is already in the cart
    const cartItemIndex = user.cartItems.findIndex(
      (item) => item.product.toString() === productId
    );

    if (cartItemIndex > -1) {
      // If it exists, update the quantity
      user.cartItems[cartItemIndex].quantity += quantity;
    } else {
      // If it doesn't exist, add it as a new item
      user.cartItems.push({ product: productId, quantity });
    }

    // 4. Save the updated user document
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: "Product added to cart successfully.",
      data: user.cartItems,
    });
  } catch (error) {
    next(error);
  }
};
