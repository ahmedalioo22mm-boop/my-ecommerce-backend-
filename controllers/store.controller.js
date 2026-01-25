/** @format */
import Store from "../models/Store.model.js";
import { cloudinary } from "../config/cloudinary.js";

export const getStoreSettings = async (req, res, next) => {
  try {
    let store = await Store.findOne();
    if (!store) {
      store = new Store();
      await store.save();
    }

    res.status(200).json({
      message: "Store settings fetched successfully",
      success: true,
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

export const updateStoreSettings = async (req, res, next) => {
  try {
    let store = await Store.findOne();
    if (!store) {
      store = new Store();
    }

    // Handle logo upload
    if (req.file) {
      // If there's an old logo, delete it from Cloudinary
      if (store.logo && store.logo.public_id) {
        await cloudinary.uploader.destroy(store.logo.public_id);
      }

      const public_id = `${req.file.asset_folder}/${req.file.display_name}`;
      store.logo = {
        url: req.file.secure_url,
        public_id: public_id,
      };
    }

    // Update other fields
    if (req.body.storeName) store.storeName = req.body.storeName;
    if (req.body.storeDescription)
      store.storeDescription = req.body.storeDescription;
    if (req.body.currency) store.currency = req.body.currency;
    if (req.body.timezone) store.timezone = req.body.timezone;

    const updatedStore = await store.save();

    res.status(200).json({
      message: "Store settings updated successfully",
      success: true,
      data: updatedStore,
    });
  } catch (error) {
    next(error);
  }
};
