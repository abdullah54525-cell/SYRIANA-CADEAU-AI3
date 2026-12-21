import { auth } from '../firebase';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ORDER_API_URL = (import.meta.env.VITE_ORDER_API_URL || 'https://syriana-cadeau-order-api-mhwe.onrender.com').trim().replace(/\/$/, '');

type UploadArea = 'catalog' | 'content' | 'products' | 'store';

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  signature: string;
}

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

async function requestUploadSignature(area: UploadArea, entityId: string): Promise<UploadSignature> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول قبل رفع الصور.');
  const idToken = await user.getIdToken();
  const response = await fetch(`${ORDER_API_URL}/v1/media/signature`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      area,
      entityId: entityId.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100) || 'shared',
      ...(area === 'products' ? { storeId: entityId } : {}),
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = typeof result.error === 'string' ? result.error : 'IMAGE_UPLOAD_AUTHORIZATION_FAILED';
    if (code === 'IMAGE_STORAGE_NOT_CONFIGURED') {
      throw new Error('خدمة Cloudinary لم تُربط بالخادم بعد. أضف بيانات Cloudinary السرية إلى إعدادات Render.');
    }
    if (code === 'IMAGE_UPLOAD_FORBIDDEN') throw new Error('ليس لديك صلاحية رفع الصور لهذا القسم أو المتجر.');
    throw new Error(code);
  }
  return result as UploadSignature;
}

export async function uploadImageFromDevice(
  file: File,
  area: UploadArea,
  entityId = 'shared'
): Promise<string> {
  const blob = await prepareImage(file);
  const signed = await requestUploadSignature(area, entityId);
  const form = new FormData();
  form.append('file', blob, 'image.jpg');
  form.append('api_key', signed.apiKey);
  form.append('timestamp', String(signed.timestamp));
  form.append('folder', signed.folder);
  form.append('public_id', signed.publicId);
  form.append('signature', signed.signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof result.error?.message === 'string' ? result.error.message : 'فشل رفع الصورة إلى Cloudinary.');
  }
  const url = typeof result.secure_url === 'string' ? result.secure_url : '';
  if (!url.startsWith('https://res.cloudinary.com/')) {
    throw new Error('أعاد مخزن الصور رابطاً غير صالح؛ لم يتم حفظ الصورة.');
  }
  return url;
}

// Images are stored in Cloudinary. Removing a reference from Firestore does not
// delete the original asset, preserving images that may still be used elsewhere.
export async function deleteUploadedImage(_downloadUrl: string): Promise<void> {
  return;
}
