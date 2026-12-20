// Cloudinary photos are stored at full size (some are several MB). Ask the CDN for a
// resized copy in the best format the browser supports. Other URLs are returned unchanged.
export function cdnImage(url, width) {
  if (typeof url !== 'string' || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url;
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

export function cdnSrcSet(url, widths) {
  if (cdnImage(url, widths[0]) === url) return undefined;
  return widths.map((w) => `${cdnImage(url, w)} ${w}w`).join(', ');
}

// Phone photos and screenshots are often several MB, which makes checkout slow on mobile
// data. Returns a data URL with the longest side capped, or the original file if that is
// smaller or the browser can't decode it.
export async function compressedDataUrl(file, maxSide = 1600) {
  const original = () => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  if (file.size < 500 * 1024) return original();

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const resized = canvas.toDataURL('image/jpeg', 0.85);
    return resized.length < file.size * 1.3 ? resized : original();
  } catch (e) {
    return original();
  }
}
