/** @format */

import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      unique: [true, "Title must be unique"],
      trim: true,
    },

    brand: {
      type: String,
    },
       slug: { 
      type: String,
      required: true,
      unique: true,
      lowercase: true, 
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
      enum: ['EGP', 'USD'],
      default: 'EGP',
    },
    sku: {
  type: String,
  unique: true,
  trim: true,
},
    stock: {
      type: Number,
      required: true,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    color: {
      type: [String],
    },

    size: {
      type: [String],
    },
    isOnSale: {
      type: Boolean,
      default: false,
    },
    discountPercent: {
      type: Number,
      default: 0,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    images: [
      // الاحتفاظ بهذه الصيغة فقط
      {
        url: { type: String, required: true },
        public_id: { type: String, required: true },
      },
    ],
    coverImage: {
      url: { type: String, required: true },
      public_id: { type: String, required: true },
    },
    reviews: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        rating: { type: Number, required: true },
        comment: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    averageRating: {
      type: Number,
      default: 0,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model("Product", productSchema);

export default Product;

