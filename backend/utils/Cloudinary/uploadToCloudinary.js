
import cloudinary from "../../services/cloudinary.fileupload.js";
import { Readable } from "stream";

export const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    try {
      if (!buffer || !Buffer.isBuffer(buffer)) {
        return reject(new Error("Invalid image buffer"));
      }

      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "ecommerce/products",
          resource_type: "image",
        },
        (error, result) => {
          if (error) {
            console.error("Cloudinary Upload Failed:", {
              message: error.message,
              http_code: error.http_code,
              name: error.name,
              headers: error.response?.headers,
              body: error.response?.data,
            });

            return reject(error);
          }

          if (!result?.secure_url || !result?.public_id) {
            return reject(
              new Error("Cloudinary returned an invalid upload result")
            );
          }

          console.log("Cloudinary Upload Successful:", {
            public_id: result.public_id,
            secure_url: result.secure_url,
          });

          resolve(result);
        }
      );

      Readable.from(buffer).pipe(stream);

      stream.on("error", (error) => {
        console.error("Cloudinary Stream Error:", error);
        reject(error);
      });
    } catch (error) {
      console.error("Cloudinary Upload Exception:", error);
      reject(error);
    }
  });
};
