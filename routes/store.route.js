/** @format */

import express from "express";
import {
  getStoreSettings,
  updateStoreSettings,
} from "../controllers/store.controller.js";
import { authentication } from "../middlewares/authentication.js";
import { isAdmin } from "../middlewares/authorization.js";
import { uploadStoreLogo } from "../middlewares/upload.js";

const router = express.Router();

router.get("/", authentication, isAdmin, getStoreSettings);
router.put("/", authentication, isAdmin, uploadStoreLogo, updateStoreSettings);

export default router;
