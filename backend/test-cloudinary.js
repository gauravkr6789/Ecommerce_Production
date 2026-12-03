
import "dotenv/config";
import cloudinary from "./services/cloudinary.fileupload.js";

try {
  const result = await cloudinary.uploader.upload(
    "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    {
      folder: "ecommerce/test",
      resource_type: "image",
    }
  );

  console.log("UPLOAD SUCCESS:", result.secure_url);
} catch (error) {
  console.log("UPLOAD FAILED:", error);
}
