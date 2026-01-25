/** @format */

import slugify from "slugify";
import Category from "../models/Category.model.js";
import Product from "../models/Product.model.js"; // <-- إضافة استيراد موديل المنتج
import { cloudinary } from "../config/cloudinary.js";
import mongoose from "mongoose"; // <-- إضافة استيراد Mongoose

export const createCategory = async (req, res, next) => {
  try {
    const { name } = req.body;

    // Validate name
    if (!name || typeof name !== "string" || name.trim() === "") {
      return res.status(400).json({
        message: "Category name is required and must be a non-empty string.",
      });
    }

    const slug = slugify(name, { lower: true, strict: true });

    const categoryData = { name, slug };


    if (req.file) {
     
      const public_id = `${req.file.asset_folder}/${req.file.display_name}`;
      categoryData.image = {
        url: req.file.secure_url,
        public_id: public_id,
      };
    }
    const newCategory = await Category.create(categoryData);

    res.status(201).json({
      message: "Category created successfully",
      data: newCategory,
    });
  } catch (error) {
    // Handle potential duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Category with this name already exists.",
      });
    }

    next(error);
  }
};

export const getCategoryWithProducts = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(identifier);
    const query = isObjectId ? { _id: identifier } : { slug: identifier };

    // 1. ابحث عن القسم أولاً
    const category = await Category.findOne(query);

    if (!category) {
      return next(new Error("Category not found.", { cause: 404 }));
    }

    // 2. ابحث عن كل المنتجات التي تنتمي لهذا القسم
    const products = await Product.find({ category: category._id });

    // 3. أرجع القسم مع مصفوفة المنتجات
    res.status(200).json({
      message: "Category and products fetched successfully",
      data: {
        category,
        products,
      },
    });
  } catch (error) {
    next(error);
  }
};
// deleteAll
export const deleteAllCategory = async (req, res, next) => {
  try {
    // 1. ابحث عن جميع الأقسام للحصول على معرّفات الصور
    const categories = await Category.find({});

    // إذا لم تكن هناك أقسام، أرجع رسالة وانتهِ
    if (categories.length === 0) {
      return res
        .status(200)
        .json({ message: "No categories found to delete." });
    }

    // 2. قم بتجميع كل public_ids من صور الأقسام
    const publicIds = categories
      .map((category) => category.image && category.image.public_id)
      .filter(Boolean); // .filter(Boolean) to remove any null/undefined values

    // 3. احذف الصور من Cloudinary إذا كانت هناك أي معرّفات
    if (publicIds.length > 0) {
      // استخدم واجهة برمجة التطبيقات الخاصة بـ cloudinary لحذف الموارد (الصور) دفعة واحدة
      await cloudinary.api.delete_resources(publicIds);
    }

    // 4. احذف جميع الأقسام من قاعدة البيانات
    const result = await Category.deleteMany({});

    // 5. أرجع رسالة نجاح توضح ما تم حذفه
    res.status(200).json({
      message:
        "All categories and their associated images have been deleted successfully.",
      deletedCategoriesCount: result.deletedCount,
      deletedImagesCount: publicIds.length,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCategory = async (req, res, next) => {
  try {
    const categories = await Category.find();
    res.status(200).json({
      message: "Categories fetched successfully",
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};
// deleteAll
export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return next(new Error("Category not found.", { cause: 404 }));
    }

    // Delete image from Cloudinary if it exists
    if (category.image && category.image.public_id) {
      await cloudinary.uploader.destroy(category.image.public_id);
    }

    const deletedCategory = await Category.findByIdAndDelete(id);

    res.status(200).json({
      message: "Category and associated images deleted successfully",
      data: deletedCategory,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return next(new Error("Category not found.", { cause: 404 }));
    }

    // If name is provided and it's different from the current one, check for uniqueness
    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({ name: name });
      if (existingCategory) {
        return res.status(409).json({
          message: "A category with this name already exists.",
        });
      }
      category.name = name;
      category.slug = slugify(name, { lower: true, strict: true });
    }

    // Handle new single image upload
    if (req.file) {
      // If there's an old image, delete it from Cloudinary
      if (category.image && category.image.public_id) {
        await cloudinary.uploader.destroy(category.image.public_id);
      }

      // Set the new image
      // After library updates, the req.file object structure from Cloudinary has changed.
      const public_id = `${req.file.asset_folder}/${req.file.display_name}`;
      category.image = {
        url: req.file.secure_url,
        public_id: public_id,
      };
    }

    const updatedCategory = await category.save();

    res.status(200).json({
      message: "Category updated successfully",
      data: updatedCategory,
    });
  } catch (error) {
    // Add specific handling for duplicate key error, just in case the above check fails due to a race condition
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A category with this name already exists.",
      });
    }
    next(error);
  }
};
export const getSingleCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);

    if (!category) {
      return next(new Error("Category not found.", { cause: 404 }));
    }

    res.status(200).json({
      message: "Category fetched successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};
