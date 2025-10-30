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
    const products = await Product.find({ isFeatured: true })
      .sort({ createdAt: -1 }) 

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

    const isFeatured = req.body.isFeatured === true || req.body.isFeatured === "true";
    const isOnSale = req.body.isOnSale === true || req.body.isOnSale === "true";

    if (!title || !description || !price || !category || !stock || !currency) {
      // If validation fails, cleanup uploaded files before sending the error.
      if (uploadedFiles) {
        const coverImageId = uploadedFiles.coverImage?.[0]?.filename;
        if (coverImageId) {
          await cloudinary.uploader.destroy(coverImageId);
        }
        const imageIds = uploadedFiles.images?.map((f) => f.filename);
        if (imageIds?.length > 0) {
          await cloudinary.api.delete_resources(imageIds);
        }
      }
      return next(
        new Error("Please provide all required fields.", { cause: 400 })
      );
    }

    if (!uploadedFiles || !uploadedFiles.coverImage || !uploadedFiles.images) {
      return next(
        new Error("Cover image and product images are required.", {
          cause: 400,
        })
      );
    }

    const slug = slugify(title, { lower: true, strict: true });
    const coverImage = {
      url: uploadedFiles.coverImage[0].path,
      public_id: uploadedFiles.coverImage[0].filename,
    };

    const images = uploadedFiles.images.map((file) => ({
      url: file.path,
      public_id: file.filename,
    }));

    const newProduct = await Product.create({
      title,
      slug,
      brand,
      description,
      price,
      currency, // <-- إضافة العملة هنا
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
    // If any error occurs during product creation (e.g., database error), cleanup the uploaded files.
    if (uploadedFiles) {
      const coverImageId = uploadedFiles.coverImage?.[0]?.filename;
      if (coverImageId) {
        await cloudinary.uploader.destroy(coverImageId);
      }
      const imageIds = uploadedFiles.images?.map((f) => f.filename);
      if (imageIds?.length > 0) {
        await cloudinary.api.delete_resources(imageIds);
      }
    }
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
    const page = req.query.page * 1 || 1;
    const limit = req.query.limit * 1 || 10; // 10 منتجات في الصفحة تلقائياً
    const skip = (page - 1) * limit;

    query = query.skip(skip).limit(limit);

    const products = await query;

    // بيانات إضافية للترقيم
    const totalProducts = await Product.countDocuments(JSON.parse(queryStr));
    const totalPages = Math.ceil(totalProducts / limit);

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

    // التحقق من وجود المنتج
    const productToUpdate = await Product.findById(id);
    if (!productToUpdate) {
      return next(new Error("Product not found to update.", { cause: 404 }));
    }

    // تحديث الـ slug إذا تم تغيير العنوان
    if (body.title) {
      body.slug = slugify(body.title, { lower: true, strict: true });
    }

    // --- قسم تحديث الصور ---

    // 1. تحديث صورة الغلاف
    if (files && files.coverImage) {
      // حذف الصورة القديمة من Cloudinary
      if (productToUpdate.coverImage && productToUpdate.coverImage.public_id) {
        await cloudinary.uploader.destroy(productToUpdate.coverImage.public_id);
      }
      // إضافة بيانات الصورة الجديدة للـ body
      body.coverImage = {
        url: files.coverImage[0].path,
        public_id: files.coverImage[0].filename,
      };
    }

    // 2. تحديث معرض الصور (إضافة صور جديدة)
    if (files && files.images) {
      const newImages = files.images.map((file) => ({
        url: file.path,
        public_id: file.filename,
      }));
      // إضافة الصور الجديدة إلى مصفوفة الصور الحالية
      body.images = [...(productToUpdate.images || []), ...newImages];
    }

    // --- نهاية قسم تحديث الصور ---

    const updatedProduct = await Product.findByIdAndUpdate(id, body, {
      new: true, // لإرجاع المستند المحدث
      runValidators: true, // لتشغيل الـ validators المعرفة في الـ Schema
    });

    res.status(200).json({
      message: "Product updated successfully",
      data: updatedProduct,
    });
  } catch (error) {
    // في حال حدوث خطأ، يجب حذف الصور التي تم رفعها للتو
    if (req.files) {
      if (req.files.coverImage) {
        await cloudinary.uploader.destroy(req.files.coverImage[0].filename);
      }
      if (req.files.images) {
        const imageIds = req.files.images.map((f) => f.filename);
        await cloudinary.api.delete_resources(imageIds);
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

    // إزالة التقييم من المصفوفة
    product.reviews.splice(reviewIndex, 1);

    // تحديث إحصائيات التقييم
    product.numReviews = product.reviews.length;
    if (product.reviews.length > 0) {
      product.averageRating =
        product.reviews.reduce((acc, item) => item.rating + acc, 0) /
        product.reviews.length;
    } else {
      product.averageRating = 0; // إعادة التعيين إلى 0 إذا لم يتبق أي تقييم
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

    // 2. تأكد من وجود الصورة في مصفوفة الصور
    const imageExists = product.images.some((img) => img.public_id === imageId);
    if (!imageExists) {
      return next(
        new Error("Image not found in this product's gallery.", {
          cause: 404,
        })
      );
    }

    await cloudinary.uploader.destroy(imageId);

    // 4. احذف الصورة من قاعدة البيانات باستخدام $pull
    product.images = product.images.filter((img) => img.public_id !== imageId);
    await product.save();

    res.status(200).json({ message: "Product image deleted successfully." });
  } catch (error) {
    next(error);
  }
};
