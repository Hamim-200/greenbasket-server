import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Keeps the file in memory (Vercel has no writable disk) and sends it to Cloudinary from there
export const uploadProductImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    if (IMAGE_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest("Image must be a JPG, PNG or WebP file"));
  },
}).single("image");
