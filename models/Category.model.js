/** @format */

import mongoose from "mongoose";

const CategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      minlength: [3, "Category name must be at least 3 characters"],
      maxlength: [32, "Category name must be at most 32 characters"],
    },
       slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true, 
    },
    image: {
      url: { type: String, required: false },
      public_id: { type: String, required: false }
    },
  },
  { timestamps: true } 
);

const Category = mongoose.model("Category", CategorySchema);
export default Category;
