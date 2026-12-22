import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";

const ready = Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret);
if (ready) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

export const isCloudinaryReady = () => ready;

// Uploads an image from memory (multer) and returns { url, publicId }.
// Images are resized to at most 1000 px and served as WebP/AVIF automatically.
export function uploadImage(buffer, folder = "greenbasket/products") {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ width: 1000, height: 1000, crop: "limit" }],
        format: "webp",
      },
      (error, result) => (error ? reject(error) : resolve({ url: result.secure_url, publicId: result.public_id })),
    );
    stream.end(buffer);
  });
}

// Removing an old image must never break the request, so errors are only logged
export async function deleteImage(publicId) {
  if (!ready || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Cloudinary delete failed:", error.message);
  }
}
