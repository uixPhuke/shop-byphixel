import 'server-only';
import { createHash } from 'node:crypto';
import { getCloudinaryEnv } from '@/lib/env';

export function signCloudinaryUpload(folder: string, publicId: string, timestamp: number) {
  const config = getCloudinaryEnv();
  if (!config) return null;
  const parameters = { folder, public_id: publicId, timestamp: String(timestamp) };
  const signatureBase = Object.entries(parameters).sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`).join('&');
  const signature = createHash('sha1').update(`${signatureBase}${config.apiSecret}`).digest('hex');
  return { cloudName: config.cloudName, apiKey: config.apiKey, timestamp, folder, publicId, signature };
}

export async function verifyCloudinaryImage(publicId: string) {
  const config = getCloudinaryEnv();
  if (!config) return false;
  const credentials = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString('base64');
  const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/resources/image/upload/${publicId.split('/').map(encodeURIComponent).join('/')}`;
  const response = await fetch(endpoint, { headers: { authorization: `Basic ${credentials}` }, signal: AbortSignal.timeout(7000), cache: 'no-store' });
  if (!response.ok) return false;
  const result: unknown = await response.json();
  if (!result || typeof result !== 'object' || !('public_id' in result) || !('resource_type' in result)) return false;
  return result.public_id === publicId && result.resource_type === 'image';
}

