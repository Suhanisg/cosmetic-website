const VIDEO_PATTERN = /\/video\/upload\/|\.(mp4|webm|mov)(\?.*)?$/i;

export const isVideo = (url) => VIDEO_PATTERN.test(url || "");

export const posterOf = (url) => (url || "").replace(/\.(mp4|webm|mov)(\?.*)?$/i, ".jpg");

export const playUrl = (url) =>
  (url || "").includes("/video/upload/") ? url.replace(/\.mov(\?.*)?$/i, ".mp4") : url;