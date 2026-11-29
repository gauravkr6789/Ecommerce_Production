import { useState } from "react";
import { getAssetUrl } from "../utils/getAssetUrl.js";

const ProductImageGallery = ({ images = [], productName }) => {
  const [selectedImage, setSelectedImage] = useState(0);

  const getImageUrl = (image) => getAssetUrl(image);

  if (!images.length) {
    return (
      <div className="w-full h-[400px] flex items-center justify-center bg-gray-100 rounded-lg text-gray-500">
        No Image
      </div>
    );
  }

  return (
    <div>
      {/* Main Image */}
      <div className="border rounded-lg overflow-hidden">
        <img
          src={getImageUrl(images[selectedImage])}
          alt={productName}
          className="w-full h-[400px] object-cover"
        />
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-3 mt-4">
          {images.map((image, index) => (
            <button
              key={image._id || index}
              type="button"
              onClick={() => setSelectedImage(index)}
              className={`border rounded-lg overflow-hidden ${
                selectedImage === index
                  ? "border-indigo-600"
                  : "border-gray-200"
              }`}
            >
              <img
                src={getImageUrl(image)}
                alt={`${productName} ${index + 1}`}
                className="w-20 h-20 object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductImageGallery;