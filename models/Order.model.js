/** @format */

import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    // 1. المستخدم الذي قام بالطلب
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User", // ربط مع موديل المستخدم
    },

    // 2. قائمة المنتجات الموجودة في الطلب
    orderItems: [
      {
        title: { type: String, required: true }, // اسم المنتج
        quantity: { type: Number, required: true }, // الكمية المطلوبة
        coverImage: { type: String, required: true }, // صورة المنتج
        price: { type: Number, required: true }, // السعر وقت الشراء
        product: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: "Product", // ربط مع موديل المنتج
        },
      },
    ],

    // 3. عنوان الشحن
    shippingAddress: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true },
    },

    // 4. طريقة الدفع ونتيجته
    paymentMethod: {
      type: String,
      required: true,
      default: "Cash on Delivery",
    },
    paymentResult: {
      id: { type: String },
      status: { type: String },
      update_time: { type: String },
      email_address: { type: String },
    },

    // 5. تفاصيل أسعار الطلب
    itemsPrice: {
      // سعر المنتجات فقط
      type: Number,
      required: true,
      default: 0.0,
    },
    taxPrice: {
      // سعر الضريبة
      type: Number,
      required: true,
      default: 0.0,
    },
    shippingPrice: {
      // سعر الشحن
      type: Number,
      required: true,
      default: 0.0,
    },
    totalPrice: {
      // السعر الإجمالي
      type: Number,
      required: true,
      default: 0.0,
    },

    // 6. حالة الطلب (الدفع والتوصيل)
    orderStatus: {
      type: String,
      required: true,
      enum: ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"],
      default: "Pending",
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
    },
    isDelivered: {
      type: Boolean,
      default: false,
    },
    deliveredAt: {
      type: Date,
    },
  },
  {
    timestamps: true, // لإضافة حقلي createdAt و updatedAt تلقائياً
  }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
