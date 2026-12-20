import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getEnv } from './config/env.js';
import { CURRENCY_META, STATIC_ASSET_EXT_RE } from './constants/index.js';
import { Book } from './models/Book.js';
import { mergeGenreOptions } from './modules/books/books.helpers.js';
import { getOrCreateSiteSettings } from './models/SiteSettings.js';
import { adminApiLimiter, generalApiLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import adminAuthRoutes from './modules/admin-auth/adminAuth.routes.js';
import booksRoutes from './modules/books/books.routes.js';
import authorsRoutes from './modules/authors/authors.routes.js';
import enquiriesRoutes from './modules/enquiries/enquiries.routes.js';
import libraryRoutes from './modules/library/library.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import readerRoutes from './modules/reader/reader.routes.js';
import ordersRoutes from './modules/orders/orders.routes.js';
import authorStudioRoutes from './modules/publishing/author.routes.js';
import newsletterRoutes from './modules/newsletter/newsletter.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import { buildRobotsTxt, buildSitemapXml, renderSeoHtml } from './modules/seo/seo.service.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Resolves correctly both from dist/server/app.js and tsx server/src/app.ts
const repoRoot = path.resolve(__dirname, '../..');
const webDistPath = path.join(repoRoot, 'dist/web');
const webAssetsPath = path.join(webDistPath, 'assets');
const webIndexPath = path.join(webDistPath, 'index.html');
const adminDistPath = path.join(repoRoot, 'dist/admin');
const adminAssetsPath = path.join(adminDistPath, 'assets');
const adminIndexPath = path.join(adminDistPath, 'index.html');
export function createApp() {
    const env = getEnv();
    const app = express();
    app.set('trust proxy', 1);
    app.disable('x-powered-by');
    app.use(helmet({
        crossOriginResourcePolicy: { policy: 'same-site' },
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
                scriptSrc: ["'self'"], // JSON-LD data blocks are non-executable and allowed under 'self'
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
                connectSrc: ["'self'", 'https:', ...env.allowedOrigins],
                workerSrc: ["'self'", 'blob:'],
                frameSrc: ["'self'", 'blob:'],
                objectSrc: ["'none'"],
                baseUri: ["'self'"],
                upgradeInsecureRequests: env.FORCE_HTTPS ? [] : null,
            },
        },
    }));
    app.use(cookieParser());
    // Preserve raw body for webhook signature verification
    app.use('/api/webhooks', express.raw({ type: 'application/json', limit: '1mb' }));
    app.use(express.json({ limit: '256kb' }));
    app.use(express.urlencoded({ extended: true, limit: '256kb' }));
    const apiCors = cors((req, callback) => {
        const rawOrigin = req.headers.origin;
        if (!rawOrigin)
            return callback(null, { origin: true, credentials: true });
        const normalized = rawOrigin.replace(/\/+$/, '');
        const fwdHostHeader = String(req.headers['x-forwarded-host'] || '');
        const fwdHost = fwdHostHeader.split(',')[0].trim();
        const hosts = [String(req.headers.host || ''), fwdHost].filter(Boolean);
        const sameHost = hosts.some((h) => normalized === `http://${h}` || normalized === `https://${h}`);
        if (env.allowedOrigins.has(normalized) || sameHost) {
            return callback(null, { origin: true, credentials: true });
        }
        return callback(new Error('Not allowed by CORS'));
    });
    // ── 1. Public, Reader & Author API: /api ────────────────────────
    const publicApi = Router();
    publicApi.use('/health', healthRoutes);
    publicApi.use(generalApiLimiter);
    publicApi.get('/config/public', async (_req, res, next) => {
        try {
            const [settings, genres] = await Promise.all([
                getOrCreateSiteSettings(),
                Book.distinct('genres', { isPublished: true }),
            ]);
            res.status(200).json({
                success: true,
                data: {
                    siteUrl: env.normalizedSiteUrl,
                    paymentMode: settings.paymentMode,
                    allowNewAuthorSubmissions: settings.allowNewAuthorSubmissions,
                    supportedLocales: settings.supportedLocales,
                    baseCurrency: settings.baseCurrency,
                    currencies: CURRENCY_META,
                    exchangeRates: settings.exchangeRates,
                    genres: mergeGenreOptions(genres),
                    social: {
                        instagram: 'https://www.instagram.com/bookweave_?exln=ZXlzdnZ3YzR1cmdp',
                        whatsapp: 'https://wa.me/918929818310',
                        threads: 'https://www.threads.com/@bookweave_',
                        facebook: 'https://www.facebook.com/profile.php?id=61595033846124',
                    },
                },
            });
        }
        catch (err) {
            next(err);
        }
    });
    publicApi.use('/auth', authRoutes);
    publicApi.use('/books', booksRoutes);
    publicApi.use('/authors', authorsRoutes);
    publicApi.use('/enquiries', enquiriesRoutes);
    publicApi.use('/newsletter', newsletterRoutes);
    publicApi.use('/reader', readerRoutes);
    publicApi.use('/author', authorStudioRoutes);
    publicApi.use('/', libraryRoutes);
    publicApi.use('/', reviewsRoutes);
    publicApi.use('/', ordersRoutes);
    publicApi.use((_req, res) => {
        res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'API endpoint not found.' });
    });
    app.use('/api', apiCors, publicApi);
    // ── 2. Isolated Admin API: /admin/api ───────────────────────────
    const adminApi = Router();
    adminApi.use((_req, res, next) => {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
        next();
    });
    adminApi.use(adminApiLimiter);
    adminApi.use('/auth', adminAuthRoutes);
    adminApi.use('/', adminRoutes);
    adminApi.use((_req, res) => {
        res.status(404).json({
            success: false,
            code: 'NOT_FOUND',
            message: 'Admin API endpoint not found.',
        });
    });
    app.use('/admin/api', apiCors, adminApi);
    // ── 3. Dynamic SEO files ────────────────────────────────────────
    app.get('/robots.txt', async (_req, res) => {
        const txt = await buildRobotsTxt();
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(txt);
    });
    app.get('/sitemap.xml', async (_req, res, next) => {
        try {
            const xml = await buildSitemapXml();
            res.setHeader('Content-Type', 'application/xml; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=600');
            res.send(xml);
        }
        catch (err) {
            next(err);
        }
    });
    // ── 4. Admin SPA: /admin ────────────────────────────────────────
    if (fs.existsSync(adminIndexPath)) {
        app.use('/admin/assets', express.static(adminAssetsPath, { maxAge: '1y', immutable: true }));
        app.use('/admin', express.static(adminDistPath, { index: false, maxAge: '1d' }));
        app.use('/admin', (req, res, next) => {
            if (req.method !== 'GET' && req.method !== 'HEAD')
                return next();
            if (STATIC_ASSET_EXT_RE.test(req.path)) {
                res.status(404).type('text/plain').send('Admin asset not found');
                return;
            }
            res.setHeader('X-Robots-Tag', 'noindex, nofollow');
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
            res.sendFile(adminIndexPath);
        });
    }
    else {
        app.get('/admin', (_req, res) => {
            res.status(503).json({
                success: false,
                message: 'Admin build not found. Run "npm run build:admin".',
            });
        });
    }
    // ── 5. Public Website SPA + SSR SEO Injection: / ────────────────
    if (fs.existsSync(webIndexPath)) {
        const cachedTemplate = fs.readFileSync(webIndexPath, 'utf8');
        app.get('/index.html', (_req, res) => res.redirect(301, '/'));
        app.use('/assets', express.static(webAssetsPath, { maxAge: '1y', immutable: true }));
        app.use('/assets', (_req, res) => {
            res.status(404).setHeader('Cache-Control', 'no-store').type('text/plain').send('Asset not found');
        });
        app.use(express.static(webDistPath, { index: false, maxAge: '1d' }));
        app.use(async (req, res, next) => {
            if (req.method !== 'GET' && req.method !== 'HEAD')
                return next();
            if (STATIC_ASSET_EXT_RE.test(req.path)) {
                res.status(404).setHeader('Cache-Control', 'no-store').type('text/plain').send('Not found');
                return;
            }
            try {
                const template = env.NODE_ENV === 'production' ? cachedTemplate : fs.readFileSync(webIndexPath, 'utf8');
                const result = await renderSeoHtml(req.path, template);
                if (result.redirectTo) {
                    res.redirect(result.statusCode, result.redirectTo);
                    return;
                }
                res.status(result.statusCode);
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
                res.send(result.html);
            }
            catch (err) {
                next(err);
            }
        });
    }
    else {
        app.get('/', (_req, res) => {
            res.status(200).json({
                success: true,
                message: 'BookWeave API v2 is running. Build web/ and admin/ to serve SPAs.',
            });
        });
    }
    app.use((_req, res) => {
        res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Route not found.' });
    });
    app.use(errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map