/**
 * Image upload helpers — bridges expo-image-picker (already installed) into
 * our `api.upload(...)` client. Used by:
 *   • buyer concierge (optional reference photos in a thread)
 *   • seller inspection (batch fallback when guided camera is skipped)
 *
 * Server-side resize + classification lives at `/api/sell/inspection/upload`,
 * so we send the picked file as-is; no client-side image-manipulator needed.
 */
import * as ImagePicker from 'expo-image-picker';
import { api } from '@/lib/api';

export interface UploadedImage {
  url: string;
  filename: string;
  size: number;
}

export async function pickFromLibrary(options?: {
  multiple?: boolean;
  quality?: number;
}): Promise<ImagePicker.ImagePickerAsset[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return [];
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: options?.quality ?? 0.7,
    allowsMultipleSelection: options?.multiple ?? false,
    selectionLimit: options?.multiple ? 12 : 1,
    exif: false,
  });
  if (res.canceled) return [];
  return res.assets ?? [];
}

export async function pickFromCamera(): Promise<ImagePicker.ImagePickerAsset | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.7,
    exif: false,
  });
  if (res.canceled) return null;
  return res.assets?.[0] ?? null;
}

function buildFormData(asset: ImagePicker.ImagePickerAsset): FormData {
  const form = new FormData();
  const filename = asset.fileName ?? `upload-${Date.now()}.jpg`;
  const type = asset.mimeType ?? 'image/jpeg';
  // RN FormData expects { uri, name, type } — TS doesn't model this well.
  form.append('file', {
    uri: asset.uri,
    name: filename,
    type,
  } as unknown as Blob);
  return form;
}

export async function uploadInspectionImage(
  asset: ImagePicker.ImagePickerAsset,
): Promise<UploadedImage | null> {
  try {
    const form = buildFormData(asset);
    return await api.upload<UploadedImage>('/api/sell/inspection/upload', form);
  } catch {
    return null;
  }
}

export async function uploadInspectionBatch(
  assets: ImagePicker.ImagePickerAsset[],
): Promise<UploadedImage[]> {
  const results = await Promise.all(assets.map((a) => uploadInspectionImage(a)));
  return results.filter((x): x is UploadedImage => x != null);
}
