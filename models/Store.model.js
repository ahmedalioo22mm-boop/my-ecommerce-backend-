/** @format */

import mongoose from "mongoose";

const StoreSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      required: [true, "Store name is required"],
      default: "My Ecommerce Store",
    },
    storeDescription: {
      type: String,
      default: "Your one-stop shop for everything",
    },
    currency: {
      type: String,
      enum: ["USD", "EUR", "GBP", "EGP"],
      default: "USD",
    },
    timezone: {
      type: String,
      enum: ["UTC", "EST", "PST", "CET"],
      default: "UTC",
    },
    logo: {
      url: {
        type: String,
        default: "",
      },
      public_id: {
        type: String,
        default: "",
      },
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Store", StoreSchema);
