import { ReadingList } from '../../models/ReadingList.js';
import { Order } from '../../models/Order.js';
import { createLocalPdfStream, getLocalPdfStat, getSignedCloudinaryPdfUrl, } from '../../config/storage.js';
import { AppError } from '../../utils/AppError.js';
export async function canReadFullBook(book, userId) {
    if (book.isFree || book.priceMinor === 0)
        return true;
    if (!userId)
        return false;
    if (book.submittedByUserId && String(book.submittedByUserId) === userId)
        return true;
    const [owned, paidOrder] = await Promise.all([
        ReadingList.exists({ userId, bookId: book._id, isOwned: true }),
        Order.exists({ userId, 'items.bookId': book._id, paymentStatus: 'paid' }),
    ]);
    return Boolean(owned || paidOrder);
}
export async function streamPdfToResponse(req, res, fileMeta, bucket, filename) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename.replace(/[^\w.-]/g, '_')}"`);
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    if (fileMeta.storageProvider === 'cloudinary_private') {
        const signedUrl = getSignedCloudinaryPdfUrl(fileMeta.key);
        const rangeHeader = req.headers.range;
        const upstream = await fetch(signedUrl, {
            headers: rangeHeader ? { Range: rangeHeader } : undefined,
        });
        if (!upstream.ok && upstream.status !== 206) {
            throw AppError.notFound('eBook file could not be loaded.');
        }
        res.status(upstream.status);
        const len = upstream.headers.get('content-length');
        const contentRange = upstream.headers.get('content-range');
        if (len)
            res.setHeader('Content-Length', len);
        if (contentRange)
            res.setHeader('Content-Range', contentRange);
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.end(buf);
        return;
    }
    const { fullPath, size } = await getLocalPdfStat(fileMeta.key, bucket);
    const range = req.headers.range;
    if (range) {
        const match = range.match(/bytes=(\d*)-(\d*)/);
        const start = match && match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match && match[2] ? Math.min(Number.parseInt(match[2], 10), size - 1) : size - 1;
        if (start >= size || start > end) {
            res.status(416).setHeader('Content-Range', `bytes */${size}`).end();
            return;
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        res.setHeader('Content-Length', String(end - start + 1));
        createLocalPdfStream(fullPath, { start, end }).pipe(res);
        return;
    }
    res.setHeader('Content-Length', String(size));
    createLocalPdfStream(fullPath).pipe(res);
}
//# sourceMappingURL=reader.service.js.map