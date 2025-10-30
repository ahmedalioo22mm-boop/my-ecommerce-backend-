/** @format */

import User from "../models/User.model.js";
import bcrypt, { truncates } from "bcryptjs";
import jwt from "jsonwebtoken";
// register start
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, message: "This email is already registered" });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
    });
    const userPayload = { id: newUser._id, role: newUser.role };

    // --- Generate Tokens ---
    const accessToken = jwt.sign(userPayload, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "20m",
    });

    const refreshToken = jwt.sign(
      userPayload,
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("token", refreshToken, {
      httpOnly: true,
      secure: isProduction, // true في الإنتاج (HTTPS), false في التطوير (HTTP)
      sameSite: isProduction ? "None" : "Lax", // "None" للاتصال عبر المواقع, "Lax" للاتصال من نفس الموقع
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    });
    const userResponse = {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    };

    res.status(201).json({
      message: "User registered successfully",
      success: true,
      data: { user: userResponse, accessToken },
    });
  } catch (error) {
    next(error);
  }
};
// register end
// logen start
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }
    const userPayload = { id: user._id, role: user.role };
    const accessToken = jwt.sign(userPayload, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "20m",
    });

    const refreshToken = jwt.sign(
      userPayload,
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("token", refreshToken, {
      httpOnly: true,
      secure: isProduction, // true في الإنتاج (HTTPS), false في التطوير (HTTP)
      sameSite: isProduction ? "None" : "Lax", // "None" للاتصال عبر المواقع, "Lax" للاتصال من نفس الموقع
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      path: "/", // Ensure path is explicitly set
    });
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    res.status(200).json({
      message: "User logged in successfully",
      success: true,
      data: { user: userResponse, accessToken },
    });
  } catch (error) {
    next(error);
  }
};
// logen end

// logout start
export const logout = async (req, res, next) => {
  try {
    const isProduction = process.env.NODE_ENV === "production";
     res.cookie("token", "", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "None" : "Lax",
       expires: new Date(0),
      path: "/",
    });
    res.status(200).json({ message: "Logout successful", success: true });
  } catch (error) {
    next(error);

  }
};
// logout end

export const refreshToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.token;

    if (!refreshToken) {
      return res
        .status(401)
        .json({ message: "Unauthorized: No token provided" });
    }
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    const foundUser = await User.findById(decoded.id).exec();
    if (!foundUser) {
      return res.status(403).json({ message: "Forbidden: User not found" });
    }

    // إنشاء Access Token جديد
    const userPayload = { id: foundUser._id, role: foundUser.role };
    const accessToken = jwt.sign(userPayload, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "20m",
    });

    res.json({ accessToken });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res
        .status(403)
        .json({ message: "Forbidden: Invalid or expired token" });
    }

    next(error);
  }
};
