const MAX_DIMENSION = 4000;
const MAX_BYTES = 2_000_000;
const SHRINK_FACTOR = 0.8;

const encode = (bitmap: ImageBitmap, scale: number) => {
  const canvas = new OffscreenCanvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale)),
  );
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a canvas");
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.9 });
};

export const compressImage = async (file: File) => {
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
  );
  let blob = await encode(bitmap, scale);
  while (blob.size > MAX_BYTES) {
    scale *= SHRINK_FACTOR;
    blob = await encode(bitmap, scale);
  }
  bitmap.close();
  return new File([blob], "image.jpg", { type: blob.type });
};
