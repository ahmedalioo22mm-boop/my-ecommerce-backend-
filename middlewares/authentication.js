/** @format */

import jwt from "jsonwebtoken";
import User from "../models/User.model.js";

// authentication - المصادقة
export const authentication = async (req, res, next) => {
  try {
    let token;

    // 1. البحث عن التوكن في الهيدر (Authorization: Bearer TOKEN)
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
    // 2. إذا لم يكن في الهيدر، ابحث عنه في الكوك
    else if (req.cookies.token) {
      token = req.cookies.token;
    }

    // 3. إذا لم يتم العثور على توكن، يتم رفض الوصول
    if (!token) {
      return next(new Error("Unauthorized: No token provided", { cause: 401 }));
    }

    // 4. التحقق من صحة التوكن باستخدام المفتاح السري الصحيح
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    // 5. خطوة الأمان: التأكد من أن المستخدم لا يزال موجودًا في قاعدة البيانات
    const currentUser = await User.findById(decoded.id).select("-password");
    if (!currentUser) {
      return next(
        new Error(
          "Authentication failed: The user for this token no longer exists.",
          { cause: 401 }
        )
      );
    }

    // 6. إضافة بيانات المستخدم المحدثة إلى كائن الطلب (req)
    req.user = currentUser;
    next();
  } catch (error) {
    // معالجة أي خطأ (مثل توكن غير صالح أو منتهي الصلاحية)
    return next(
      new Error("Authentication failed: Invalid or expired token", {
        cause: 401,
      })
    );
  }
};
