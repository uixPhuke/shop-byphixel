export function cloudinaryImageUrl(publicId: string | null | undefined, width: number) {
  const demoImages = ['parka.jpg', 'motion.jpg', 'print.webp', 'style.webp'];
  if (publicId?.startsWith('local-demo/')) {
    const file = publicId.slice('local-demo/'.length);
    return demoImages.includes(file) ? `/editorial/${file}` : null;
  }
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!publicId || !cloudName) return null;
  const encodedId = publicId.split('/').map(encodeURIComponent).join('/');
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/f_auto,q_auto,w_${width},c_limit/${encodedId}`;
}
