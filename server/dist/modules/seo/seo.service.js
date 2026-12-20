import { getEnv } from '../../config/env.js';
import { Book } from '../../models/Book.js';
import { Author } from '../../models/Author.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { escapeHtmlAttr, escapeXml } from '../../utils/security.js';
let sitemapCache = null;
export function invalidateSeoCache() {
    sitemapCache = null;
}
function buildOgCoverUrl(coverUrl) {
    if (!coverUrl)
        return `${getEnv().normalizedSiteUrl}/logo.png`;
    // Optimize Cloudinary cover URL for 1200x630 Open Graph previews
    if (coverUrl.includes('res.cloudinary.com') && coverUrl.includes('/upload/')) {
        return coverUrl.replace('/upload/', '/upload/c_pad,w_1200,h_630,b_rgb:f7eedc,q_auto,f_auto/');
    }
    return coverUrl;
}
export async function buildRobotsTxt() {
    const siteUrl = getEnv().normalizedSiteUrl;
    return [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /admin/',
        'Disallow: /api/',
        'Disallow: /author/',
        'Disallow: /library',
        'Disallow: /profile',
        'Disallow: /wishlist',
        'Disallow: /checkout',
        'Disallow: /read/',
        'Disallow: /login',
        'Disallow: /register',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
    ].join('\n');
}
export async function buildSitemapXml() {
    const now = Date.now();
    if (sitemapCache && sitemapCache.expiresAt > now) {
        return sitemapCache.xml;
    }
    const siteUrl = getEnv().normalizedSiteUrl;
    const [books, authors] = await Promise.all([
        Book.find({ isPublished: true, slug: { $exists: true, $ne: '' } })
            .select('slug updatedAt publishedAt')
            .sort({ publishedAt: -1 })
            .lean(),
        Author.find({ isDeleted: { $ne: true }, showOnWebsite: { $ne: false }, slug: { $exists: true, $ne: '' } })
            .select('slug updatedAt')
            .sort({ updatedAt: -1 })
            .lean(),
    ]);
    const urls = [
        { loc: `${siteUrl}/`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'daily', priority: '1.0' },
        { loc: `${siteUrl}/books`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'daily', priority: '0.9' },
        { loc: `${siteUrl}/authors`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'weekly', priority: '0.8' },
        { loc: `${siteUrl}/services`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'monthly', priority: '0.8' },
        { loc: `${siteUrl}/about`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'monthly', priority: '0.6' },
        { loc: `${siteUrl}/contact`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'monthly', priority: '0.7' },
        { loc: `${siteUrl}/privacy-policy`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'yearly', priority: '0.3' },
        { loc: `${siteUrl}/terms`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'yearly', priority: '0.3' },
        { loc: `${siteUrl}/refund-policy`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'yearly', priority: '0.3' },
        { loc: `${siteUrl}/royalty-policy`, lastmod: new Date().toISOString().slice(0, 10), changefreq: 'yearly', priority: '0.4' },
    ];
    for (const book of books) {
        const mod = (book.updatedAt || book.publishedAt || new Date()).toISOString().slice(0, 10);
        urls.push({
            loc: `${siteUrl}/books/${encodeURIComponent(book.slug)}`,
            lastmod: mod,
            changefreq: 'weekly',
            priority: '0.85',
        });
    }
    for (const author of authors) {
        const mod = (author.updatedAt || new Date()).toISOString().slice(0, 10);
        urls.push({
            loc: `${siteUrl}/authors/${encodeURIComponent(author.slug)}`,
            lastmod: mod,
            changefreq: 'monthly',
            priority: '0.7',
        });
    }
    const body = urls
        .map((u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(u.loc)}" />
    <xhtml:link rel="alternate" hreflang="hi" href="${escapeXml(u.loc)}?lang=hi" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(u.loc)}" />
  </url>`)
        .join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>`;
    sitemapCache = { xml, expiresAt: now + 10 * 60 * 1000 };
    return xml;
}
function injectHeadAndFallback(template, meta) {
    const safeTitle = escapeHtmlAttr(meta.title);
    const safeDesc = escapeHtmlAttr(meta.description.slice(0, 300));
    const safeCanon = escapeHtmlAttr(meta.canonical);
    const safeImg = escapeHtmlAttr(meta.ogImage);
    const robots = meta.robots || 'index, follow';
    const jsonLdTags = meta.jsonLd
        .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`)
        .join('\n    ');
    const headBlock = `<title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="robots" content="${robots}" />
    <link rel="canonical" href="${safeCanon}" />
    <link rel="alternate" hreflang="en" href="${safeCanon}" />
    <link rel="alternate" hreflang="hi" href="${safeCanon}?lang=hi" />
    <link rel="alternate" hreflang="x-default" href="${safeCanon}" />
    <meta property="og:site_name" content="BookWeave" />
    <meta property="og:type" content="${escapeHtmlAttr(meta.ogType)}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${safeCanon}" />
    <meta property="og:image" content="${safeImg}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImg}" />
    ${jsonLdTags}`;
    let out = template.replace(/<!--\s*SEO_HEAD_START\s*-->[\s\S]*?<!--\s*SEO_HEAD_END\s*-->/, headBlock);
    if (meta.noscriptHtml) {
        out = out.replace(/<!--\s*SEO_NOSCRIPT\s*-->/, `<noscript><main style="max-width:760px;margin:40px auto;padding:0 20px;font-family:Georgia,serif;color:#263329">${meta.noscriptHtml}</main></noscript>`);
    }
    else {
        out = out.replace(/<!--\s*SEO_NOSCRIPT\s*-->/, '');
    }
    return out;
}
export async function renderSeoHtml(pathname, template) {
    const siteUrl = getEnv().normalizedSiteUrl;
    const settings = await getOrCreateSiteSettings().catch(() => null);
    const defaultTitle = settings?.seoDefaults?.siteTitle || 'BookWeave — Independent Book Publishing & Digital Books';
    const defaultDesc = settings?.seoDefaults?.siteDescription ||
        'Publish your book with BookWeave, track transparent royalties, discover independent authors, and read curated digital editions online.';
    const defaultOg = settings?.seoDefaults?.defaultOgImage || `${siteUrl}/logo.png`;
    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    // Non-indexed private app routes
    if (/^\/(author|library|wishlist|checkout|read|login|register|forgot-password|orders|profile)(\/|$)/.test(cleanPath)) {
        return {
            statusCode: 200,
            html: injectHeadAndFallback(template, {
                title: `BookWeave`,
                description: defaultDesc,
                canonical: `${siteUrl}${cleanPath}`,
                ogType: 'website',
                ogImage: defaultOg,
                robots: 'noindex, nofollow',
                jsonLd: [],
            }),
        };
    }
    // Book detail page: /books/:slug
    const bookMatch = cleanPath.match(/^\/books\/([^/]+)$/);
    if (bookMatch) {
        const rawSlug = decodeURIComponent(bookMatch[1]).toLowerCase();
        const book = await Book.findOne({ slug: rawSlug, isPublished: true }).lean();
        if (!book) {
            const legacyBook = await Book.findOne({ previousSlugs: rawSlug, isPublished: true })
                .select('slug')
                .lean();
            if (legacyBook?.slug) {
                return { html: '', statusCode: 301, redirectTo: `/books/${legacyBook.slug}` };
            }
            return {
                statusCode: 404,
                html: injectHeadAndFallback(template, {
                    title: 'Book Not Found — BookWeave',
                    description: 'The book you are looking for could not be found.',
                    canonical: `${siteUrl}${cleanPath}`,
                    ogType: 'website',
                    ogImage: defaultOg,
                    robots: 'noindex, nofollow',
                    jsonLd: [],
                    noscriptHtml: '<h1>Book not found</h1><p>Explore our <a href="/books">published catalogue</a>.</p>',
                }),
            };
        }
        const canonical = `${siteUrl}/books/${book.slug}`;
        const title = book.metaTitle || `${book.title} by ${book.author} — BookWeave`;
        const description = book.metaDescription || book.description.slice(0, 160);
        const ogImage = buildOgCoverUrl(book.coverImage?.url || defaultOg);
        const bookGenres = Array.isArray(book.genres) ? book.genres.filter(Boolean) : [];
        const bookSchema = {
            '@context': 'https://schema.org',
            '@type': 'Book',
            name: book.title,
            author: { '@type': 'Person', name: book.author },
            ...(bookGenres.length ? { genre: bookGenres } : {}),
            inLanguage: book.language || 'en',
            description: book.description.slice(0, 500),
            image: book.coverImage?.url || defaultOg,
            url: canonical,
            publisher: { '@type': 'Organization', name: 'BookWeave', url: siteUrl },
            bookFormat: 'https://schema.org/EBook',
            ...(book.isbn ? { isbn: book.isbn } : {}),
            ...(book.pageCount > 0 ? { numberOfPages: book.pageCount } : {}),
            ...(book.publishedAt ? { datePublished: new Date(book.publishedAt).toISOString().slice(0, 10) } : {}),
            offers: {
                '@type': 'Offer',
                priceCurrency: book.baseCurrency || 'INR',
                price: book.isFree ? '0.00' : (book.priceMinor / 100).toFixed(2),
                availability: 'https://schema.org/InStock',
                url: canonical,
            },
            ...(book.ratingCount > 0
                ? {
                    aggregateRating: {
                        '@type': 'AggregateRating',
                        ratingValue: Number(book.ratingAvg.toFixed(2)),
                        reviewCount: book.ratingCount,
                        bestRating: 5,
                        worstRating: 1,
                    },
                }
                : {}),
        };
        const breadcrumb = {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
                { '@type': 'ListItem', position: 2, name: 'Books', item: `${siteUrl}/books` },
                { '@type': 'ListItem', position: 3, name: book.title, item: canonical },
            ],
        };
        return {
            statusCode: 200,
            html: injectHeadAndFallback(template, {
                title,
                description,
                canonical,
                ogType: 'book',
                ogImage,
                jsonLd: [bookSchema, breadcrumb],
                noscriptHtml: `<h1>${escapeHtmlAttr(book.title)}</h1><p>By ${escapeHtmlAttr(book.author)}${bookGenres.length ? ` &bull; ${escapeHtmlAttr(bookGenres.join(', '))}` : ''}</p><p>${escapeHtmlAttr(book.description)}</p>`,
            }),
        };
    }
    // Author detail page: /authors/:slug
    const authorMatch = cleanPath.match(/^\/authors\/([^/]+)$/);
    if (authorMatch) {
        const rawSlug = decodeURIComponent(authorMatch[1]).toLowerCase();
        const author = await Author.findOne({ slug: rawSlug, isDeleted: { $ne: true }, showOnWebsite: { $ne: false } }).lean();
        if (!author) {
            return {
                statusCode: 404,
                html: injectHeadAndFallback(template, {
                    title: 'Author Not Found — BookWeave',
                    description: 'The author profile you requested was not found.',
                    canonical: `${siteUrl}${cleanPath}`,
                    ogType: 'profile',
                    ogImage: defaultOg,
                    robots: 'noindex, nofollow',
                    jsonLd: [],
                }),
            };
        }
        const canonical = `${siteUrl}/authors/${author.slug}`;
        const personSchema = {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: author.name,
            jobTitle: author.designation || 'Author',
            description: author.bio,
            image: author.profileImage?.url || defaultOg,
            url: canonical,
        };
        return {
            statusCode: 200,
            html: injectHeadAndFallback(template, {
                title: `${author.name} — Author at BookWeave`,
                description: author.bio?.slice(0, 160) || `Explore books written by ${author.name} on BookWeave.`,
                canonical,
                ogType: 'profile',
                ogImage: author.profileImage?.url || defaultOg,
                jsonLd: [personSchema],
                noscriptHtml: `<h1>${escapeHtmlAttr(author.name)}</h1><p>${escapeHtmlAttr(author.bio)}</p>`,
            }),
        };
    }
    // Static marketing pages
    const staticPages = {
        '/': { title: defaultTitle, description: defaultDesc },
        '/books': {
            title: 'Books Catalogue — Read & Buy Independent Books | BookWeave',
            description: 'Browse published fiction, poetry, non-fiction, and personal growth titles from BookWeave authors. Read digital editions online or order physical copies.',
        },
        '/authors': {
            title: 'Our Authors — Meet BookWeave Storytellers',
            description: 'Discover the independent authors, poets, and thinkers publishing their books with BookWeave.',
        },
        '/services': {
            title: 'Book Publishing Services — Editing, Design, ISBN & Distribution | BookWeave',
            description: 'Manuscript editing, cover design, interior typography, ISBN registration assistance, printing, and worldwide distribution guidance.',
        },
        '/about': {
            title: 'About BookWeave — Independent Book Publishing House',
            description: 'Learn how BookWeave helps authors bring thoughtful books to readers with transparent royalties and dedicated publishing support.',
        },
        '/contact': {
            title: 'Contact & Start Publishing Your Book | BookWeave',
            description: 'Share your manuscript details with the BookWeave editorial team to begin your publishing journey.',
        },
        '/privacy-policy': {
            title: 'Privacy Policy — BookWeave',
            description: 'How BookWeave collects, protects, and manages reader and author personal information.',
        },
        '/terms': {
            title: 'Terms of Service — BookWeave',
            description: 'Terms covering BookWeave reader accounts, digital edition licensing, and author publishing submissions.',
        },
        '/refund-policy': {
            title: 'Refund Policy — BookWeave',
            description: 'Cancellation and refund guidelines for digital books and reserved orders on BookWeave.',
        },
        '/royalty-policy': {
            title: 'Royalty Policy — BookWeave',
            description: 'Transparent author royalty rates, monthly ledger reporting, and payout schedules on BookWeave.',
        },
    };
    const pageMeta = staticPages[cleanPath];
    const isUnknownStatic = !pageMeta;
    const jsonLd = [];
    if (cleanPath === '/') {
        jsonLd.push({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'BookWeave',
            url: siteUrl,
            logo: `${siteUrl}/logo.png`,
            sameAs: [
                'https://www.instagram.com/bookweave_',
                'https://www.threads.com/@bookweave_',
                'https://www.facebook.com/profile.php?id=61595033846124',
            ],
        }, {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'BookWeave',
            url: siteUrl,
            potentialAction: {
                '@type': 'SearchAction',
                target: `${siteUrl}/books?q={search_term_string}`,
                'query-input': 'required name=search_term_string',
            },
        }, {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
                {
                    '@type': 'Question',
                    name: 'Can I publish my book myself on BookWeave?',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Yes. Use the 3-step Author Studio wizard to upload your cover, PDF eBook, external bookstore links, and pricing, then submit for editorial review.',
                    },
                },
                {
                    '@type': 'Question',
                    name: 'How are author royalties updated?',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Monthly sales across BookWeave PDF editions and external print channels are logged into your Author Studio revenue ledger along with payout records.',
                    },
                },
            ],
        });
    }
    return {
        statusCode: isUnknownStatic ? 404 : 200,
        html: injectHeadAndFallback(template, {
            title: pageMeta?.title || 'Page Not Found — BookWeave',
            description: pageMeta?.description || defaultDesc,
            canonical: `${siteUrl}${cleanPath}`,
            ogType: 'website',
            ogImage: defaultOg,
            robots: isUnknownStatic ? 'noindex, nofollow' : 'index, follow',
            jsonLd,
        }),
    };
}
//# sourceMappingURL=seo.service.js.map