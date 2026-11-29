const apiBase = (import.meta.env.VITE_SERVER_URL || import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") || "").replace(/\/$/, "");

export const getAssetUrl = (asset) => {
  if (!asset) return "";
  const path = typeof asset === "string" ? asset : asset.url;
  if (!path) return "";
  if (/^https?:\/\//i.test(path) || path.startsWith("data:")) return path;
  return `${apiBase}${path.startsWith("/") ? path : `/${path}`}`;
};
