import { auth, storage } from '../firebase';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;


type UploadArea = 'catalog' | 'content' | 'products' | 'store';

type UploadArea = 'catalog' | 'content' | 'products' | 'store';

async function prepareImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('يرجى اختيار ملف صورة فقط.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('حجم الصورة يجب ألا يتجاوز 5 ميغابايت.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذرت قراءة الصورة.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      image.onload = () => {
        const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('تعذر تجهيز الصورة.'));
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => blob && blob.size <= MAX_IMAGE_BYTES
            ? resolve(blob)
            : reject(new Error('الصورة بعد الضغط يجب ألا تتجاوز 5 ميغابايت.')),
          'image/jpeg',
          0.84
        );
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFromDevice(
  file: File,
  area: UploadArea,
  entityId = 'shared'
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول قبل رفع الصور.');
  const blob = await prepareImage(file);
  const safeEntity = entityId.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80) || 'shared';
  const objectRef = ref(storage, `platform/${user.uid}/${area}/${safeEntity}-${Date.now()}.jpg`);
  try {
    await uploadBytes(objectRef, blob, { contentType: 'image/jpeg', cacheControl: 'public,max-age=31536000' });
    return await getDownloadURL(objectRef);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'storage/unauthorized') throw new Error('رفض Firebase Storage رفع الصورة. تحقق من توثيق بريد المالك ونشر قواعد Storage.');
    if (code === 'storage/bucket-not-found') throw new Error('حاوية Firebase Storage غير مفعّلة أو غير موجودة في المشروع.');
    throw error;
  }
}

// Images are stored in Cloudinary. Removing a reference from Firestore does not
// delete the original asset, preserving images that may still be used elsewhere.
export async function deleteUploadedImage(_downloadUrl: string): Promise<void> {
  return;
}
