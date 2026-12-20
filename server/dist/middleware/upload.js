import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { fileTypeFromBuffer, fileTypeFromFile } from 'file-type';
import { ALLOWED_IMAGE_MIME_TYPES, ALLOWED_PDF_MIME_TYPES } from '../constants/index.js';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
function getTempUploadDir() {
    const env = getEnv();
    const fallbackDir = path.join(os.tmpdir(), 'bookweave-uploads');
    if (env.PDF_STORAGE_PROVIDER === 'cloudinary_private') {
        fs.mkdirSync(fallbackDir, { recursive: true });
        return fallbackDir;
    }
    const dir = path.resolve(env.resolvedPrivateStorageDir, 'tmp');
    try {
        fs.mkdirSync(dir, { recursive: true });
        fs.accessSync(dir, fs.constants.W_OK);
        return dir;
    }
    catch (err) {
        console.warn('[Upload] Private temp dir not writable, falling back to OS tmpdir:', err.message);
        fs.mkdirSync(fallbackDir, { recursive: true });
        return fallbackDir;
    }
}
const imageMemoryUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // final exact limit enforced in validator from env
        files: 1,
    },
});
export function singleImageUpload(fieldName) {
    return [
        imageMemoryUpload.single(fieldName),
        async (req, _res, next) => {
            if (!req.file)
                return next();
            const maxBytes = getEnv().maxImageBytes;
            if (req.file.size > maxBytes) {
                return next(AppError.badRequest(`Image must be under ${getEnv().MAX_IMAGE_UPLOAD_MB} MB.`));
            }
            try {
                const detected = await fileTypeFromBuffer(req.file.buffer);
                if (!detected || !ALLOWED_IMAGE_MIME_TYPES.has(detected.mime)) {
                    return next(AppError.badRequest('Only valid JPEG, PNG, and WebP images are allowed.'));
                }
                req.file.mimetype = detected.mime;
                return next();
            }
            catch {
                return next(AppError.badRequest('Unable to validate uploaded image.'));
            }
        },
    ];
}
const bookAssetsDiskStorage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        try {
            cb(null, getTempUploadDir());
        }
        catch (err) {
            cb(err, '');
        }
    },
    filename: (_req, file, cb) => {
        const ext = file.fieldname === 'ebookPdf' ? '.pdf' : path.extname(file.originalname) || '.bin';
        cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
    },
});
const bookAssetsMulter = multer({
    storage: bookAssetsDiskStorage,
    limits: {
        fileSize: 200 * 1024 * 1024, // fine-grained per-field check right after
        files: 2,
    },
});
export async function cleanupUploadedFiles(req) {
    const files = req.files;
    if (!files)
        return;
    for (const list of Object.values(files)) {
        for (const file of list) {
            if (file.path)
                await fsp.unlink(file.path).catch(() => { });
        }
    }
}
export function bookMediaUpload() {
    return [
        bookAssetsMulter.fields([
            { name: 'coverImage', maxCount: 1 },
            { name: 'ebookPdf', maxCount: 1 },
        ]),
        async (req, _res, next) => {
            const files = req.files || {};
            const env = getEnv();
            try {
                const cover = files.coverImage?.[0];
                if (cover) {
                    if (cover.size > env.maxImageBytes) {
                        await cleanupUploadedFiles(req);
                        return next(AppError.badRequest(`Cover image must be under ${env.MAX_IMAGE_UPLOAD_MB} MB.`));
                    }
                    const detected = await fileTypeFromFile(cover.path);
                    if (!detected || !ALLOWED_IMAGE_MIME_TYPES.has(detected.mime)) {
                        await cleanupUploadedFiles(req);
                        return next(AppError.badRequest('Cover must be a valid JPEG, PNG, or WebP image.'));
                    }
                    cover.mimetype = detected.mime;
                }
                const pdf = files.ebookPdf?.[0];
                if (pdf) {
                    if (pdf.size > env.maxPdfBytes) {
                        await cleanupUploadedFiles(req);
                        return next(AppError.badRequest(`eBook PDF must be under ${env.MAX_PDF_UPLOAD_MB} MB.`));
                    }
                    const detected = await fileTypeFromFile(pdf.path);
                    if (!detected || !ALLOWED_PDF_MIME_TYPES.has(detected.mime)) {
                        await cleanupUploadedFiles(req);
                        return next(AppError.badRequest('Uploaded eBook file must be a valid PDF document.'));
                    }
                    pdf.mimetype = 'application/pdf';
                }
                return next();
            }
            catch (err) {
                await cleanupUploadedFiles(req);
                console.error('[Upload] Failed to validate uploaded files:', err.message);
                return next(AppError.badRequest('Failed to validate uploaded files.'));
            }
        },
    ];
}
//# sourceMappingURL=upload.js.map