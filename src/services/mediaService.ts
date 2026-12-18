import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../firebase';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const safeSegment = (value: string) =>
  value.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80) || 'image';

async function prepareImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('يرجى اختيار ملف صورة فقط.');
  if (file.size >= MAX_IMAGE_BYTES) throw new Error('حجم الصورة يجب أن يكون أقل من 5 ميغابايت.');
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
        canvas.toBlob((blob) => blob && blob.size < 5 * 1024 * 1024 ? resolve(blob) : reject(new Error('الصورة بعد الضغط يجب أن تكون أقل من 5 ميغابايت.')), 'image/jpeg', 0.84);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFromDevice(
  file: File,
  area: 'catalog' | 'content' | 'products',
  entityId = 'shared'
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول قبل رفع الصور.');
  const blob = await prepareImage(file);
  const path = area === 'products'
    ? `stores/${safeSegment(entityId)}/products/${crypto.randomUUID()}.jpg`
    : `platform/${user.uid}/${area}/${safeSegment(entityId)}-${crypto.randomUUID()}.jpg`;
  const target = ref(storage, path);
  await uploadBytes(target, blob, {
    contentType: 'image/jpeg',
    customMetadata: { uploadedBy: user.uid, originalName: file.name.slice(0, 120) },
  });
  return getDownloadURL(target);
}

export async function deleteUploadedImage(downloadUrl: string): Promise<void> {
  if (!downloadUrl || !downloadUrl.includes('firebasestorage.googleapis.com')) return;
  if (!auth.currentUser) throw new Error('يجب تسجيل الدخول قبل حذف الصور.');
  await deleteObject(ref(storage, downloadUrl));
}
