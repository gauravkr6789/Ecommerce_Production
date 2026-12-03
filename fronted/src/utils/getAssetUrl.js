const apiBase = (
  import.meta.env.VITE_SERVER_URL ||
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
  ""
).replace(/\/$/, "");

/**
 * Resolve an image returned by the API.
 * Cloudinary URLs are already absolute HTTPS URLs and must be used as-is.
 * Legacy relative upload paths are resolved against the backend server URL.
 */
export const getAssetUrl = (asset) => {
  if (!asset) return "";

  const path = typeof asset === "string" ? asset : asset.url;
  if (typeof path !== "string" || !path.trim()) return "";

  const normalizedPath = path.trim();
  if (/^(https?:)?\/\//i.test(normalizedPath) || normalizedPath.startsWith("data:")) {
    return normalizedPath;
  }

  return `${apiBase}${normalizedPath.startsWith("/") ? normalizedPath : `/${normalizedPath}`}`;
};
