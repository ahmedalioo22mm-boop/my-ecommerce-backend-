/** @format */

import mongoose from "mongoose";
import Product from "../models/Product.model.js";
import { cloudinary } from "../config/cloudinary.js";
import slugify from "slugify";
export const searchProduct = async (req, res, next) => {
  try {
    // 1. احصل على كلمة البحث من الـ query string (e.g., /search?q=keyword)
    const { q } = req.query;

    // إذا لم يتم توفير كلمة بحث، أرجع خطأ
    if (!q) {
      return res.status(400).json({
        message: "Please provide a search term in the 'q' query parameter.",
      });
    }

    const searchCriteria = {
      $or: [
        { title: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { brand: { $regex: q, $options: "i" } },
      ],
    };

    // 3. ابحث عن المنتجات التي تطابق المعايير
    const products = await Product.find(searchCriteria);

    // 4. أرجع النتائج
    res.status(200).json({
      message: `Found ${products.length} products.`,
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

export const getFeaturedProducts = async (req, res, next) => {
  try {
    const limit = req.query.limit * 1 || 5; // جلب 5 منتجات مميزة كحد أقصى
    const products = await Product.find({ isFeatured: true }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      message: "Featured products fetched successfully",
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

export const getOnSaleProducts = async (req, res, next) => {
  try {
    const limit = req.query.limit * 1 || 10; // جلب 10 منتجات مخفضة
    const products = await Product.find({ isOnSale: true })
      .sort({ discountPercent: -1 }) // عرض الخصومات الأكبر أولاً
      .limit(limit);

    res.status(200).json({
      message: "On-sale products fetched successfully",
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  const uploadedFiles = req.files;

  // Helper function to correctly get public_id and delete files
  const cleanupFiles = async () => {
    if (!uploadedFiles) return;
    try {
      if (uploadedFiles.coverImage?.[0]) {
        const file = uploadedFiles.coverImage[0];
        const public_id = `${file.asset_folder}/${file.display_name}`;
        await cloudinary.uploader.destroy(public_id);
      }
      if (uploadedFiles.images?.length > 0) {
        const public_ids = uploadedFiles.images.map(
          (f) => `${f.asset_folder}/${f.display_name}`
        );
        await cloudinary.api.delete_resources(public_ids);
      }
    } catch (cleanupError) {
      console.error("Error during file cleanup:", cleanupError);
    }
  };

  try {
    const {
      title,
      brand,
      description,
      price,
      currency,
      sku,
      stock,
      color,
      size,
      discountPercent,
      category,
    } = req.body;

    const isFeatured =
      req.body.isFeatured === true || req.body.isFeatured === "true";
    const isOnSale = req.body.isOnSale === true || req.body.isOnSale === "true";

    if (!title || !description || !price || !category || !stock || !currency) {
      await cleanupFiles();
      return next(
        new Error("Please provide all required fields.", { cause: 400 })
      );
    }

    if (!uploadedFiles || !uploadedFiles.coverImage) {
      return next(
        new Error("Cover image is required.", {
          cause: 400,
        })
      );
    }

    const slug = slugify(title, { lower: true, strict: true });

    // Correctly map cover image data
    const coverImageFile = uploadedFiles.coverImage[0];
    const coverImage = {
      url: coverImageFile.secure_url,
      public_id: `${coverImageFile.asset_folder}/${coverImageFile.display_name}`,
    };

    // Correctly map gallery images data
    const images =
      uploadedFiles.images && uploadedFiles.images.length > 0
        ? uploadedFiles.images.map((file) => ({
            url: file.secure_url,
            public_id: `${file.asset_folder}/${file.display_name}`,
          }))
        : [];

    const newProduct = await Product.create({
      title,
      slug,
      brand,
      description,
      price,
      currency,
      sku,
      stock,
      coverImage,
      images,
      isFeatured,
      color,
      size,
      isOnSale,
      discountPercent,
      category,
    });

    res.status(201).json({
      message: "Product created successfully",
      data: newProduct,
    });
  } catch (error) {
    // If any other error occurs during product creation, cleanup the uploaded files.
    await cleanupFiles();
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    // 1. (الأفضل) جلب الـ id من الرابط (مثال: /products/delete/:id)
    const { id } = req.params;

    // 2. ابحث عن المنتج أولاً للحصول على معرفات الصور
    const product = await Product.findById(id);

    // 3. معالجة خطأ "المنتج غير موجود" بشكل صحيح
    if (!product) {
      return next(new Error("Product not found with this ID.", { cause: 404 }));
    }

    // 4. حذف الصور من Cloudinary
    if (product.coverImage && product.coverImage.public_id) {
      await cloudinary.uploader.destroy(product.coverImage.public_id);
    }
    // حذف باقي الصور
    if (product.images && product.images.length > 0) {
      const publicIds = product.images.map((image) => image.public_id);
      await cloudinary.api.delete_resources(publicIds);
    }

    // 5. الآن، احذف المنتج من قاعدة البيانات
    await Product.findByIdAndDelete(id);

    // 6. إرسال رد نجاح صحيح
    res.status(200).json({
      message: "Product and all associated images deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
export const createProductReview = async (req, res, next) => {
  const { rating, comment } = req.body;
  const { productId } = req.params;
  // نفترض أن معرّف المستخدم متاح في req.user._id من الـ middleware
  const userId = req.user._id;

  try {
    const product = await Product.findById(productId);

    if (!product) {
      return next(new Error("Product not found.", { cause: 404 }));
    }

    // التأكد أن المستخدم لم يقم بالتقييم مسبقاً
    const alreadyReviewed = product.reviews.find(
      (r) => r.user.toString() === userId.toString()
    );

    if (alreadyReviewed) {
      return next(
        new Error("You have already reviewed this product.", { cause: 400 })
      );
    }

    // إنشاء تقييم جديد
    const review = {
      user: userId,
      rating: Number(rating),
      comment,
    };

    product.reviews.push(review);

    // تحديث إحصائيات التقييم
    product.numReviews = product.reviews.length;
    product.averageRating =
      product.reviews.reduce((acc, item) => item.rating + acc, 0) /
      product.reviews.length;

    await product.save();

    res.status(201).json({ message: "Review added successfully." });
  } catch (error) {
    next(error);
  }
};
export const getAllProducts = async (req, res, next) => {
  try {
    // --- الفلترة المتقدمة ---
    const queryObj = { ...req.query };
    const excludedFields = ["page", "sort", "limit", "fields"];
    excludedFields.forEach((el) => delete queryObj[el]);

    // تحويل الفلاتر لتكون متوافقة مع Mongoose (e.g., gte, lte)
    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, (match) => `${match}`);

    let query = Product.find(JSON.parse(queryStr));

    // --- الفرز ---
    if (req.query.sort) {
      const sortBy = req.query.sort.split(",").join(" ");
      query = query.sort(sortBy);
    } else {
      query = query.sort("-createdAt"); // الفرز التلقائي حسب الأحدث
    }

    // --- تحديد الحقول ---
    if (req.query.fields) {
      const fields = req.query.fields.split(",").join(" ");
      query = query.select(fields);
    } else {
      query = query.select("-__v"); // استثناء الحقل __v تلقائياً
    }

    // --- الترقيم (Pagination) ---
    let page = req.query.page * 1 || 1;
    const limit = req.query.limit * 1 || 10; // 10 منتجات في الصفحة تلقائياً

    // بيانات إضافية للترقيم
    const totalProducts = await Product.countDocuments(JSON.parse(queryStr));
    const totalPages = Math.ceil(totalProducts / limit);

    // التأكد من أن الصفحة ضمن النطاق
    if (page < 1) {
      // بدلاً من إرجاع خطأ، أعد توجيه إلى الصفحة الأولى
      page = 1;
    }
    if (page > totalPages && totalPages > 0) {
      // بدلاً من إرجاع خطأ، أعد توجيه إلى الصفحة الأخيرة
      page = totalPages;
    }

    const skip = (page - 1) * limit;

    query = query.skip(skip).limit(limit);

    const products = await query;

    res.status(200).json({
      message: "Products fetched successfully",
      totalProducts,
      totalPages,
      currentPage: page,
      results: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const { id: identifier } = req.params; // إعادة تسمية المتغير ليكون أوضح
    const isObjectId = mongoose.Types.ObjectId.isValid(identifier);

    // تحديد معيار البحث بناءً على نوع المعرف
    const query = isObjectId ? { _id: identifier } : { slug: identifier };

    const product = await Product.findOne(query)
      .populate("category", "name")
      .populate("reviews.user", "name email");

    if (!product) {
      return next(new Error("Product not found.", { cause: 404 }));
    }

    res.status(200).json({
      message: "Product fetched successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = req.body;
    const files = req.files;

    // Handle boolean conversion for isFeatured and isOnSale
    if (body.isFeatured !== undefined) {
      body.isFeatured = body.isFeatured === true || body.isFeatured === "true";
    }
    if (body.isOnSale !== undefined) {
      body.isOnSale = body.isOnSale === true || body.isOnSale === "true";
    }

    const productToUpdate = await Product.findById(id);
    if (!productToUpdate) {
      return next(new Error("Product not found to update.", { cause: 404 }));
    }

    if (body.title) {
      body.slug = slugify(body.title, { lower: true, strict: true });
    }

    // --- Image Update Section ---

    // 1. Update cover image
    if (files && files.coverImage) {
      // Delete old image from Cloudinary
      if (productToUpdate.coverImage && productToUpdate.coverImage.public_id) {
        await cloudinary.uploader.destroy(productToUpdate.coverImage.public_id);
      }
      // Add new image data to the body
      const coverImageFile = files.coverImage[0];
      body.coverImage = {
        url: coverImageFile.secure_url,
        public_id: `${coverImageFile.asset_folder}/${coverImageFile.display_name}`,
      };
    }

    // 2. Update image gallery (add new images)
    if (files && files.images) {
      const newImages = files.images.map((file) => ({
        url: file.secure_url,
        public_id: `${file.asset_folder}/${file.display_name}`,
      }));
      // Add new images to the existing images array
      body.images = [...(productToUpdate.images || []), ...newImages];
    }

    // --- End Image Update Section ---

    const updatedProduct = await Product.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      message: "Product updated successfully",
      data: updatedProduct,
    });
  } catch (error) {
    // If an error occurs, cleanup any newly uploaded files
    if (req.files) {
      try {
        if (req.files.coverImage) {
          const file = req.files.coverImage[0];
          const public_id = `${file.asset_folder}/${file.display_name}`;
          await cloudinary.uploader.destroy(public_id);
        }
        if (req.files.images) {
          const public_ids = req.files.images.map(
            (f) => `${f.asset_folder}/${f.display_name}`
          );
          await cloudinary.api.delete_resources(public_ids);
        }
      } catch (cleanupError) {
        console.error(
          "Error during file cleanup in updateProduct:",
          cleanupError
        );
      }
    }
    next(error);
  }
};

export const updateProductReview = async (req, res, next) => {
  const { productId, reviewId } = req.params;
  const { rating, comment } = req.body;
  const userId = req.user._id;

  try {
    const product = await Product.findById(productId);

    if (!product) {
      return next(new Error("Product not found.", { cause: 404 }));
    }

    // Mongoose sub-document .id() method to find a review by its ID
    const review = product.reviews.id(reviewId);

    if (!review) {
      return next(new Error("Review not found.", { cause: 404 }));
    }

    // التأكد أن المستخدم هو صاحب التقييم
    if (review.user.toString() !== userId.toString()) {
      return next(
        new Error("Not authorized to update this review.", { cause: 403 })
      );
    }

    // تحديث التقييم
    review.rating = rating || review.rating;
    review.comment = comment || review.comment;

    // إعادة حساب متوسط التقييم
    product.averageRating =
      product.reviews.reduce((acc, item) => item.rating + acc, 0) /
      product.reviews.length;

    await product.save();

    res.status(200).json({ message: "Review updated successfully." });
  } catch (error) {
    next(error);
  }
};

export const deleteProductReview = async (req, res, next) => {
  const { productId, reviewId } = req.params;
  const userId = req.user._id;
  // نفترض أن دور المستخدم متاح أيضاً للتحقق إذا كان مديراً
  const userRole = req.user.role;

  try {
    const product = await Product.findById(productId);

    if (!product) {
      return next(new Error("Product not found.", { cause: 404 }));
    }

    const reviewIndex = product.reviews.findIndex(
      (r) => r._id.toString() === reviewId
    );

    if (reviewIndex === -1) {
      return next(new Error("Review not found.", { cause: 404 }));
    }

    const review = product.reviews[reviewIndex];

    // التأكد أن المستخدم هو صاحب التقييم أو مدير
    if (review.user.toString() !== userId.toString() && userRole !== "admin") {
      return next(
        new Error("Not authorized to delete this review.", { cause: 403 })
      );
    }

    product.reviews.splice(reviewIndex, 1);

    // تحديث إحصائيات التقييم
    product.numReviews = product.reviews.length;
    if (product.reviews.length > 0) {
      product.averageRating =
        product.reviews.reduce((acc, item) => item.rating + acc, 0) /
        product.reviews.length;
    } else {
      product.averageRating = 0;
    }

    await product.save();

    res.status(200).json({ message: "Review deleted successfully." });
  } catch (error) {
    next(error);
  }
};

export const deleteProductImage = async (req, res, next) => {
  const { productId, imageId } = req.params; // imageId is the public_id

  try {
    // 1. ابحث عن المنتج
    const product = await Product.findById(productId);
    if (!product) {
      return next(new Error("Product not found.", { cause: 404 }));
    }

    const imageExists = product.images.some((img) => img.public_id === imageId);
    if (!imageExists) {
      return next(
        new Error("Image not found in this product's gallery.", {
          cause: 404,
        })
      );
    }

    await cloudinary.uploader.destroy(imageId);

    product.images = product.images.filter((img) => img.public_id !== imageId);
    await product.save();

    res.status(200).json({ message: "Product image deleted successfully." });
  } catch (error) {
    next(error);
  }
};

export const getDashboardStats = async (req, res, next) => {
  try {
    // إحصائيات المنتجات
    const totalProducts = await Product.countDocuments();
    const featuredProducts = await Product.countDocuments({ isFeatured: true });
    const onSaleProducts = await Product.countDocuments({
      discountPercent: { $gt: 0 },
    });

    // إحصائيات المستخدمين
    const User = (await import("../models/User.model.js")).default;
    const totalUsers = await User.countDocuments();

    // إحصائيات الطلبات
    const Order = (await import("../models/Order.model.js")).default;
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: "pending" });
    const completedOrders = await Order.countDocuments({ status: "delivered" });

    // إجمالي الإيرادات
    const revenueResult = await Order.aggregate([
      { $match: { status: "delivered" } },
      { $group: { _id: null, totalRevenue: { $sum: "$totalPrice" } } },
    ]);
    const totalRevenue =
      revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

    // إحصائيات الفئات
    const Category = (await import("../models/Category.model.js")).default;
    const totalCategories = await Category.countDocuments();

    // أحدث الفئات (آخر 5)
    const recentCategories = await Category.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name images");

    // المنتجات الأكثر مبيعاً (افتراضياً، يمكن تحسينه لاحقاً)
    const topProducts = await Product.find()
      .sort({ createdAt: -1 }) // مؤقتاً، يمكن تغييره إلى مبيعات
      .limit(5)
      .select("title price images coverImage");

    res.status(200).json({
      message: "Dashboard stats fetched successfully",
      data: {
        products: {
          total: totalProducts,
          featured: featuredProducts,
          onSale: onSaleProducts,
        },
        users: {
          total: totalUsers,
        },
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          completed: completedOrders,
        },
        revenue: totalRevenue,
        categories: {
          total: totalCategories,
        },
        recentCategories,
        topProducts,
      },
    });
  } catch (error) {
    next(error);
  }
};
