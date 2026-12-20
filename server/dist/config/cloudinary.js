import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'node:stream';
import { getEnv } from './env.js';
let configured = false;
export function isCloudinaryConfigured() {
    const env = getEnv();
    return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}
export function ensureCloudinaryConfigured() {
    if (configured)
        return;
    const env = getEnv();
    cloudinary.config({
        cloud_name: env.CLOUDINARY_CLOUD_NAME,
        api_key: env.CLOUDINARY_API_KEY,
        api_secret: env.CLOUDINARY_API_SECRET,
        secure: true,
    });
    configured = true;
}
export function uploadImageBuffer(buffer, folder) {
    if (!isCloudinaryConfigured()) {
        throw new Error('Cloudinary is not configured. Please check CLOUDINARY_* environment variables.');
    }
    ensureCloudinaryConfigured();
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({
            folder,
            resource_type: 'image',
            type: 'upload',
            quality: 'auto',
            fetch_format: 'auto',
        }, (error, result) => {
            if (error)
                return reject(error);
            if (!result?.secure_url || !result?.public_id) {
                return reject(new Error('Invalid Cloudinary upload response'));
            }
            resolve({ url: result.secure_url, publicId: result.public_id });
        });
        Readable.from(buffer).pipe(stream);
    });
}
export async function deleteCloudinaryAsset(publicId, resourceType = 'image', type = 'upload') {
    if (!publicId || !isCloudinaryConfigured())
        return;
    ensureCloudinaryConfigured();
    try {
        await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
            type,
        });
    }
    catch (err) {
        console.error('[Cloudinary] Failed to delete asset:', err.message);
    }
}
export { cloudinary };
//# sourceMappingURL=cloudinary.js.map