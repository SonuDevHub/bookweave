/**
 * Professional, idempotent MongoDB bootstrap & seed script for BookWeave.
 *
 * Usage (after `npm run build:server`, or via `npx tsx src/scripts/seed.ts`):
 *   node server/dist/scripts/seed.js              # Core + demo data in dev/test; core-only in production
 *   node server/dist/scripts/seed.js --core-only  # Only SiteSettings, RBAC roles & .env Super Admin
 *   node server/dist/scripts/seed.js --with-demo  # Force demo data across every module
 *   node server/dist/scripts/seed.js --dry-run    # Preview actions without writing to MongoDB
 *
 * Modules seeded in demo mode (every module has >= 1 realistic record):
 *   1. SiteSettings          (global config, tax, FX rates, SEO defaults)
 *   2. Role (RBAC)           (Super Admin + Editorial, Finance, Support roles)
 *   3. Admin / Sub-Admins    (.env Super Admin + 2 role-scoped demo sub-admins)
 *   4. Authors               (5 profiles, 2 linked to Author Studio users)
 *   5. Users                 (5 accounts: 3 readers [en/hi, INR/USD] + 2 authors)
 *   6. Books & Submissions   (10 books covering published/approved/submitted/under_review/changes_requested/draft)
 *   7. Orders, Invoices & Counters (6 orders: paid/free/reserved/pending_payment/cancelled + issued invoices)
 *   8. ReadingList           (6 entries across want_to_read/currently_reading/finished + bookmarks)
 *   9. Wishlist              (4 saved books across readers)
 *  10. Reviews               (6 reviews across approved/pending/hidden with recalculated book ratings)
 *  11. Payouts               (3 payouts: paid/processing/pending via bank_transfer & upi)
 *  12. RevenueEntry          (manual_admin + order_auto entries across all 5 channels & 3 statuses)
 *  13. Enquiries             (5 publishing enquiries across new/in-progress/contacted/closed, en/hi)
 *  14. NewsletterSubscriber  (6 subscribers across en/hi, multiple sources, active + unsubscribed)
 *  15. AuditLog              (8 immutable admin activity records across modules)
 *
 * Note: `Otp` is intentionally NOT seeded because OTPs are ephemeral TTL security tokens.
 *
 * Guarantees:
 *   - Strictly idempotent: safe to run repeatedly without duplicating records.
 *   - Strictly non-destructive: NEVER drops collections or deletes/overwrites existing records.
 *   - Zero hardcoded passwords: Super Admin uses ADMIN_EMAIL/ADMIN_PASSWORD from .env;
 *     demo users and sub-admins get random passwords printed once on creation.
 */
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { DEFAULT_EXCHANGE_RATES, } from '../constants/index.js';
import { Admin } from '../models/Admin.js';
import { AuditLog } from '../models/AuditLog.js';
import { Author } from '../models/Author.js';
import { Book } from '../models/Book.js';
import { getNextSequence } from '../models/Counter.js';
import { Enquiry } from '../models/Enquiry.js';
import { Invoice } from '../models/Invoice.js';
import { NewsletterSubscriber } from '../models/NewsletterSubscriber.js';
import { Order } from '../models/Order.js';
import { Payout } from '../models/Payout.js';
import { ReadingList } from '../models/ReadingList.js';
import { RevenueEntry } from '../models/RevenueEntry.js';
import { Review } from '../models/Review.js';
import { Role, ensureSuperAdminRole } from '../models/Role.js';
import { getOrCreateSiteSettings } from '../models/SiteSettings.js';
import { User } from '../models/User.js';
import { Wishlist } from '../models/Wishlist.js';
import { pickAvatarColor } from '../utils/avatarColor.js';
import { calculateRoyaltyMinor } from '../utils/money.js';
const args = new Set(process.argv.slice(2));
const isDryRun = args.has('--dry-run');
const forceCoreOnly = args.has('--core-only');
const forceWithDemo = args.has('--with-demo');
const CUSTOM_ROLES = [
    {
        name: 'Editorial Manager',
        slug: 'editorial-manager',
        description: 'Manages book submissions, authors, reader reviews, enquiries, and newsletter subscribers.',
        permissions: {
            dashboard: ['view'],
            books: ['view', 'create', 'edit', 'delete', 'approve'],
            authors: ['view', 'create', 'edit', 'delete'],
            enquiries: ['view', 'edit', 'export'],
            reviews: ['view', 'approve', 'delete'],
            newsletter: ['view', 'export'],
        },
    },
    {
        name: 'Finance Manager',
        slug: 'finance-manager',
        description: 'Manages monthly revenue entries, author payouts, and order confirmations/invoices.',
        permissions: {
            dashboard: ['view'],
            authors: ['view'],
            revenue: ['view', 'create', 'edit', 'export'],
            payouts: ['view', 'create', 'edit', 'approve'],
            orders: ['view', 'approve', 'export'],
        },
    },
    {
        name: 'Support Coordinator',
        slug: 'support-coordinator',
        description: 'Handles author enquiries, moderates reader reviews, and views catalogue and newsletter lists.',
        permissions: {
            dashboard: ['view'],
            books: ['view'],
            authors: ['view'],
            enquiries: ['view', 'edit'],
            reviews: ['view', 'approve'],
            newsletter: ['view'],
        },
    },
];
const DEMO_SUBADMINS = [
    {
        name: 'Riya Chatterjee',
        email: 'editorial.demo@thebookweave.com',
        mobilePrefix: '+91',
        mobile: '9800011001',
        roleSlug: 'editorial-manager',
    },
    {
        name: 'Devansh Kulkarni',
        email: 'finance.demo@thebookweave.com',
        mobilePrefix: '+91',
        mobile: '9800011002',
        roleSlug: 'finance-manager',
    },
];
const DEMO_AUTHORS = [
    {
        name: 'Meera Kulkarni',
        slug: 'meera-kulkarni',
        designation: 'Novelist & Essayist',
        bio: 'Meera writes literary fiction and reflective essays rooted in coastal Indian towns, memory, and quiet everyday resilience.',
        websiteUrl: 'https://thebookweave.com',
        socialLinks: {
            instagram: 'https://instagram.com/meerakulkarni.writes',
            twitter: 'https://x.com/meerakulkarni',
            linkedin: '',
        },
        payoutDetails: {
            accountHolder: 'Meera Kulkarni',
            bankName: 'HDFC Bank',
            accountLast4: '4821',
            ifscCode: 'HDFC0001234',
            upiId: 'meera.writes@okhdfcbank',
        },
        isFeatured: true,
        profileImage: {
            url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80',
            publicId: '',
        },
    },
    {
        name: 'Raghav Menon',
        slug: 'raghav-menon',
        designation: 'Poet & Translator',
        bio: 'Raghav explores contemporary verse and bilingual storytelling across English and Hindi traditions.',
        websiteUrl: 'https://thebookweave.com',
        socialLinks: {
            instagram: 'https://instagram.com/raghavmenon.poetry',
            twitter: '',
            linkedin: 'https://linkedin.com/in/raghavmenon',
        },
        payoutDetails: {
            accountHolder: 'Raghav Menon',
            bankName: 'ICICI Bank',
            accountLast4: '7319',
            ifscCode: 'ICIC0000456',
            upiId: 'raghav.menon@okicici',
        },
        isFeatured: true,
        profileImage: {
            url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
            publicId: '',
        },
    },
    {
        name: 'Ananya Deshmukh',
        slug: 'ananya-deshmukh',
        designation: 'Educator & Non-Fiction Author',
        bio: 'Ananya writes practical, calm guides on creative habits, deep reading, and independent publishing.',
        websiteUrl: 'https://thebookweave.com',
        socialLinks: {
            instagram: 'https://instagram.com/ananyadeshmukh.books',
            twitter: 'https://x.com/ananyawrites',
            linkedin: 'https://linkedin.com/in/ananyadeshmukh',
        },
        payoutDetails: {
            accountHolder: 'Ananya Deshmukh',
            bankName: 'State Bank of India',
            accountLast4: '9054',
            ifscCode: 'SBIN0004321',
            upiId: 'ananya.books@oksbi',
        },
        isFeatured: true,
        profileImage: {
            url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
            publicId: '',
        },
    },
    {
        name: 'Vikram Joshi',
        slug: 'vikram-joshi',
        designation: 'Historian & Hindi Storyteller',
        bio: 'Vikram chronicles forgotten lanes, regional architecture, and heartfelt stories in both Hindi and English.',
        websiteUrl: 'https://thebookweave.com',
        socialLinks: {
            instagram: 'https://instagram.com/vikramjoshi.stories',
            twitter: '',
            linkedin: '',
        },
        payoutDetails: {
            accountHolder: 'Vikram Joshi',
            bankName: 'Axis Bank',
            accountLast4: '2167',
            ifscCode: 'UTIB0000789',
            upiId: 'vikram.joshi@okaxis',
        },
        isFeatured: false,
        profileImage: {
            url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
            publicId: '',
        },
    },
    {
        name: 'Nandini Iyer',
        slug: 'nandini-iyer',
        designation: 'Food Writer & Memoirist',
        bio: 'Nandini weaves heirloom recipes, family kitchens, and travel memories into comforting narrative non-fiction.',
        websiteUrl: 'https://thebookweave.com',
        socialLinks: {
            instagram: 'https://instagram.com/nandiniiyer.kitchen',
            twitter: '',
            linkedin: '',
        },
        payoutDetails: {
            accountHolder: 'Nandini Iyer',
            bankName: 'Kotak Mahindra Bank',
            accountLast4: '6602',
            ifscCode: 'KKBK0000912',
            upiId: 'nandini.iyer@kotak',
        },
        isFeatured: false,
        profileImage: {
            url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80',
            publicId: '',
        },
    },
];
const DEMO_USERS = [
    {
        key: 'priya',
        name: 'Priya Nair',
        email: 'reader.demo@thebookweave.com',
        phone: '+91 98200 10001',
        isAuthor: false,
        preferredLocale: 'en',
        preferredCurrency: 'INR',
        emailVerified: true,
        isBlocked: false,
        billing: {
            addressLine1: '14 Palm Grove Lane, Bandra West',
            city: 'Mumbai',
            state: 'Maharashtra',
            postalCode: '400050',
            country: 'India',
            gstin: '',
        },
    },
    {
        key: 'arjun',
        name: 'Arjun Sharma',
        email: 'arjun.demo@thebookweave.com',
        phone: '+91 98111 20002',
        isAuthor: false,
        preferredLocale: 'hi',
        preferredCurrency: 'INR',
        emailVerified: true,
        isBlocked: false,
        billing: {
            addressLine1: '22 Civil Lines',
            city: 'Jaipur',
            state: 'Rajasthan',
            postalCode: '302006',
            country: 'India',
            gstin: '',
        },
    },
    {
        key: 'elena',
        name: 'Elena Parker',
        email: 'elena.demo@thebookweave.com',
        phone: '+1 415 555 0148',
        isAuthor: false,
        preferredLocale: 'en',
        preferredCurrency: 'USD',
        emailVerified: true,
        isBlocked: false,
        billing: {
            addressLine1: '408 Market Street, Suite 12',
            city: 'San Francisco',
            state: 'CA',
            postalCode: '94105',
            country: 'United States',
            gstin: '',
        },
    },
    {
        key: 'meera_author',
        name: 'Meera Kulkarni',
        email: 'meera.author.demo@thebookweave.com',
        phone: '+91 98220 30003',
        isAuthor: true,
        authorSlug: 'meera-kulkarni',
        preferredLocale: 'en',
        preferredCurrency: 'INR',
        emailVerified: true,
        isBlocked: false,
        billing: {
            addressLine1: '7 Sea View Road',
            city: 'Pune',
            state: 'Maharashtra',
            postalCode: '411004',
            country: 'India',
            gstin: '',
        },
    },
    {
        key: 'raghav_author',
        name: 'Raghav Menon',
        email: 'raghav.author.demo@thebookweave.com',
        phone: '+91 98450 40004',
        isAuthor: true,
        authorSlug: 'raghav-menon',
        preferredLocale: 'hi',
        preferredCurrency: 'INR',
        emailVerified: true,
        isBlocked: false,
        billing: {
            addressLine1: '19 Indiranagar 100ft Road',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
            country: 'India',
            gstin: '',
        },
    },
];
const DEMO_BOOKS = [
    {
        title: 'Letters from the Monsoon Porch',
        subtitle: 'Quiet stories of distance, homecoming, and tea',
        slug: 'letters-from-the-monsoon-porch',
        authorSlug: 'meera-kulkarni',
        submittedByUserKey: 'meera_author',
        genres: ['Fiction', 'Literary'],
        language: 'en',
        description: 'Set across twelve rainy evenings in a coastal town, this linked collection traces handwritten letters that reunite three generations of a family learning to listen again.',
        isbn: '978-93-00000-01-1',
        pageCount: 214,
        publicationYear: 2026,
        edition: 'First Edition',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [
            { store: 'amazon', label: 'Amazon India', url: 'https://www.amazon.in' },
            { store: 'flipkart', label: 'Flipkart', url: 'https://www.flipkart.com' },
        ],
        isFree: false,
        priceMinor: 24900,
        royaltyRatePercent: 70,
        publishingStatus: 'published',
        isPublished: true,
        reviewNotes: 'Approved for publication after final copyedit.',
        viewCount: 342,
        purchaseCount: 19,
        metaTitle: 'Letters from the Monsoon Porch by Meera Kulkarni — BookWeave',
        metaDescription: 'A warm collection of linked fiction set along the monsoon coast.',
    },
    {
        title: 'Ink & Banyan Shadows',
        subtitle: 'Selected poems in calm cadence',
        slug: 'ink-and-banyan-shadows',
        authorSlug: 'raghav-menon',
        submittedByUserKey: 'raghav_author',
        genres: ['Poetry'],
        language: 'en',
        description: 'Forty-eight short poems reflecting on morning train rides, old notebooks, disappearing bookstores, and the ordinary kindness found between strangers.',
        isbn: '978-93-00000-02-8',
        pageCount: 112,
        publicationYear: 2026,
        edition: 'First Edition',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [
            { store: 'amazon', label: 'Amazon India', url: 'https://www.amazon.in' },
        ],
        isFree: true,
        priceMinor: 0,
        royaltyRatePercent: 70,
        publishingStatus: 'published',
        isPublished: true,
        reviewNotes: 'Published as a featured free poetry reader edition.',
        viewCount: 418,
        purchaseCount: 31,
        metaTitle: 'Ink & Banyan Shadows by Raghav Menon — Free Poetry eBook',
        metaDescription: 'Read forty-eight contemporary poems free online on BookWeave.',
    },
    {
        title: 'The Patient Craft of Writing',
        subtitle: 'A grounded companion for first-time independent authors',
        slug: 'the-patient-craft-of-writing',
        authorSlug: 'ananya-deshmukh',
        submittedByUserKey: '',
        genres: ['Personal Growth', 'Non-fiction'],
        language: 'en',
        description: 'From building a sustainable writing desk routine to preparing a manuscript for editing, design, and honest royalty tracking, this guide strips away publishing overwhelm.',
        isbn: '978-93-00000-03-5',
        pageCount: 248,
        publicationYear: 2026,
        edition: 'First Edition',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [
            { store: 'amazon', label: 'Amazon India', url: 'https://www.amazon.in' },
            { store: 'flipkart', label: 'Flipkart', url: 'https://www.flipkart.com' },
            { store: 'barnes_noble', label: 'Barnes & Noble', url: 'https://www.barnesandnoble.com' },
        ],
        isFree: false,
        priceMinor: 29900,
        royaltyRatePercent: 70,
        publishingStatus: 'published',
        isPublished: true,
        reviewNotes: '',
        viewCount: 289,
        purchaseCount: 14,
        metaTitle: 'The Patient Craft of Writing by Ananya Deshmukh — BookWeave',
        metaDescription: 'Practical guidance for finishing and publishing your first book.',
    },
    {
        title: 'Notes from Small Libraries',
        subtitle: 'Essays on slow reading across towns',
        slug: 'notes-from-small-libraries',
        authorSlug: 'ananya-deshmukh',
        submittedByUserKey: '',
        genres: ['Non-fiction', 'Essays'],
        language: 'en',
        description: 'A thoughtful tour through community reading rooms, hand-stamped borrowing cards, and the people who keep neighbourhood shelves alive.',
        isbn: '978-93-00000-04-2',
        pageCount: 186,
        publicationYear: 2026,
        edition: 'First Edition',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [
            { store: 'notion_press', label: 'Notion Press', url: 'https://notionpress.com' },
        ],
        isFree: false,
        priceMinor: 19900,
        royaltyRatePercent: 70,
        publishingStatus: 'published',
        isPublished: true,
        reviewNotes: '',
        viewCount: 175,
        purchaseCount: 8,
        metaTitle: 'Notes from Small Libraries by Ananya Deshmukh — BookWeave',
        metaDescription: 'Essays celebrating community reading rooms and independent bookshelves.',
    },
    {
        title: 'Khamosh Galiyon Ki Dhoop',
        subtitle: 'पुरानी यादों और अपनापन से भरी हिंदी कहानियाँ',
        slug: 'khamosh-galiyon-ki-dhoop',
        authorSlug: 'vikram-joshi',
        submittedByUserKey: '',
        genres: ['Fiction', 'Literary'],
        language: 'hi',
        description: 'बनारस और जयपुर की शांत गलियों से जुड़ी दस संवेदनशील हिंदी कहानियाँ, जो रिश्ते, शहर और बदलते समय को बेहद सादगी से सामने रखती हैं।',
        isbn: '978-93-00000-05-9',
        pageCount: 168,
        publicationYear: 2026,
        edition: 'First Edition',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [
            { store: 'amazon', label: 'Amazon India', url: 'https://www.amazon.in' },
        ],
        isFree: false,
        priceMinor: 18900,
        royaltyRatePercent: 70,
        publishingStatus: 'published',
        isPublished: true,
        reviewNotes: 'Approved Hindi literary edition.',
        viewCount: 230,
        purchaseCount: 12,
        metaTitle: 'Khamosh Galiyon Ki Dhoop by Vikram Joshi — Hindi eBook | BookWeave',
        metaDescription: 'Ten intimate Hindi stories celebrating small lanes, memories, and warmth.',
    },
    {
        title: 'Winter Train to Shimla',
        subtitle: 'Draft submission awaiting editorial review',
        slug: 'winter-train-to-shimla',
        authorSlug: 'raghav-menon',
        submittedByUserKey: 'raghav_author',
        genres: ['Memoir'],
        language: 'en',
        description: 'A sample manuscript submission placed in the editorial queue so administrators can verify the review and approval workflow.',
        isbn: '',
        pageCount: 164,
        publicationYear: 2026,
        edition: 'Submission',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [],
        isFree: false,
        priceMinor: 17900,
        royaltyRatePercent: 70,
        publishingStatus: 'submitted',
        isPublished: false,
        reviewNotes: '',
        viewCount: 0,
        purchaseCount: 0,
        metaTitle: '',
        metaDescription: '',
    },
    {
        title: 'Echoes of Deccan Stone',
        subtitle: 'Architectural walks through forgotten forts',
        slug: 'echoes-of-deccan-stone',
        authorSlug: 'vikram-joshi',
        submittedByUserKey: '',
        genres: ['History', 'Non-fiction'],
        language: 'en',
        description: 'An illustrated historical journey across basalt citadels, stepwells, and quiet temple towns of the Deccan plateau, ready for final publishing.',
        isbn: '978-93-00000-06-6',
        pageCount: 276,
        publicationYear: 2026,
        edition: 'First Edition',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [],
        isFree: false,
        priceMinor: 34900,
        royaltyRatePercent: 70,
        publishingStatus: 'approved',
        isPublished: false,
        reviewNotes: 'Editorial check complete — ready to publish.',
        viewCount: 0,
        purchaseCount: 0,
        metaTitle: 'Echoes of Deccan Stone by Vikram Joshi — BookWeave',
        metaDescription: 'Illustrated architectural history across the Deccan plateau.',
    },
    {
        title: 'Saffron Kitchen Chronicles',
        subtitle: 'Heirloom stories from grandmother notebooks',
        slug: 'saffron-kitchen-chronicles',
        authorSlug: 'nandini-iyer',
        submittedByUserKey: '',
        genres: ['Memoir', 'Non-fiction'],
        language: 'en',
        description: 'Part memoir, part culinary archive capturing handwritten spice notes, festive mornings, and the stories passed down across three kitchens.',
        isbn: '',
        pageCount: 198,
        publicationYear: 2026,
        edition: 'Submission',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [],
        isFree: false,
        priceMinor: 27900,
        royaltyRatePercent: 70,
        publishingStatus: 'under_review',
        isPublished: false,
        reviewNotes: 'Currently reviewing chapter formatting and cover typography.',
        viewCount: 0,
        purchaseCount: 0,
        metaTitle: '',
        metaDescription: '',
    },
    {
        title: 'Quiet Rivers (Working Cut)',
        subtitle: 'Revisions requested on opening chapters',
        slug: 'quiet-rivers-first-draft',
        authorSlug: 'meera-kulkarni',
        submittedByUserKey: 'meera_author',
        genres: ['Poetry', 'Literary'],
        language: 'en',
        description: 'A reflective prose-poetry chapbook exploring seasonal shifts along river towns. Returned to the author for minor formatting revisions.',
        isbn: '',
        pageCount: 96,
        publicationYear: 2026,
        edition: 'Revised Draft',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [],
        isFree: false,
        priceMinor: 15900,
        royaltyRatePercent: 70,
        publishingStatus: 'changes_requested',
        isPublished: false,
        reviewNotes: 'Please add a short table of contents and upload a higher-resolution cover.',
        viewCount: 0,
        purchaseCount: 0,
        metaTitle: '',
        metaDescription: '',
    },
    {
        title: 'Midnight Atlas Notes',
        subtitle: 'Unpublished author draft',
        slug: 'midnight-atlas-notes',
        authorSlug: 'nandini-iyer',
        submittedByUserKey: '',
        genres: ['Essays', 'Personal Growth'],
        language: 'en',
        description: 'Early travel essays and late-night train sketches saved in draft mode while the manuscript is still being compiled.',
        isbn: '',
        pageCount: 140,
        publicationYear: 2026,
        edition: 'Draft',
        coverImage: {
            url: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80',
            publicId: '',
        },
        physicalLinks: [],
        isFree: false,
        priceMinor: 22900,
        royaltyRatePercent: 70,
        publishingStatus: 'draft',
        isPublished: false,
        reviewNotes: '',
        viewCount: 0,
        purchaseCount: 0,
        metaTitle: '',
        metaDescription: '',
    },
];
const DEMO_ENQUIRIES = [
    {
        authorName: 'Kavita Rao',
        email: 'kavita.demo@example.com',
        phone: '+91 98000 00001',
        bookTitle: 'Saffron Mornings',
        genre: 'Fiction',
        manuscriptStatus: 'Ready',
        services: ['Editing & Proofreading', 'Book Cover & Design'],
        message: 'Sample enquiry: I have a completed 55,000-word novel ready for editing and digital publishing.',
        status: 'new',
        adminNotes: '',
        locale: 'en',
    },
    {
        authorName: 'Siddharth Verma',
        email: 'siddharth.demo@example.com',
        phone: '+91 98000 00002',
        bookTitle: 'Field Notes in Physics',
        genre: 'Academic',
        manuscriptStatus: 'Editing',
        services: ['Publishing & ISBN Support', 'Printing & Distribution'],
        message: 'Sample enquiry: Looking for ISBN support and print-plus-eBook distribution for an undergraduate workbook.',
        status: 'contacted',
        adminNotes: 'Initial call scheduled to review PDF layout requirements.',
        locale: 'en',
    },
    {
        authorName: 'Pooja Tiwari',
        email: 'pooja.demo@example.com',
        phone: '+91 98000 00003',
        bookTitle: 'Bhor Ke Geet',
        genre: 'Poetry',
        manuscriptStatus: 'Ready',
        services: ['Editing & Proofreading', 'Publishing & ISBN Support'],
        message: 'मेरी 60 हिंदी कविताओं का संग्रह तैयार है। डिजिटल और प्रिंट प्रकाशन की जानकारी चाहिए।',
        status: 'in-progress',
        adminNotes: 'Reviewing Hindi font embedding options for interior typesetting.',
        locale: 'hi',
    },
    {
        authorName: 'Nikhil Bansal',
        email: 'nikhil.demo@example.com',
        phone: '+91 98000 00004',
        bookTitle: 'Calm Product Teams',
        genre: 'Business',
        manuscriptStatus: 'First Draft',
        services: ['Book Cover & Design', 'Marketing & Launch'],
        message: 'Interested in launch planning and cover concepts for a practical handbook on small engineering teams.',
        status: 'new',
        adminNotes: '',
        locale: 'en',
    },
    {
        authorName: 'Farah Siddiqui',
        email: 'farah.demo@example.com',
        phone: '+91 98000 00005',
        bookTitle: 'Courtyard Letters',
        genre: 'Memoir',
        manuscriptStatus: 'Published',
        services: ['Printing & Distribution'],
        message: 'Requesting global paperback reprint quote for our second edition run of 250 copies.',
        status: 'closed',
        adminNotes: 'Quote shared and author decided to postpone reprint to next quarter.',
        locale: 'en',
    },
];
const DEMO_NEWSLETTER = [
    { email: 'newsletter1.demo@example.com', locale: 'en', source: 'seed', isActive: true },
    { email: 'newsletter2.demo@example.com', locale: 'en', source: 'seed', isActive: true },
    { email: 'aarav.reader@example.com', locale: 'en', source: 'homepage', isActive: true },
    { email: 'kavyapathak@example.com', locale: 'hi', source: 'footer', isActive: true },
    { email: 'global.reader@example.com', locale: 'en', source: 'book_page', isActive: true },
    { email: 'past.subscriber@example.com', locale: 'en', source: 'footer', isActive: false },
];
function currentAndPreviousMonths() {
    const now = new Date();
    const fmt = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    return [fmt(now), fmt(prev)];
}
function monthLabel(periodMonth) {
    const [y, m] = periodMonth.split('-').map(Number);
    const d = new Date(Date.UTC(y, (m || 1) - 1, 1));
    return d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
async function recalculateBookRating(bookId) {
    const rows = await Review.find({ bookId, status: 'approved' }).select('rating').lean();
    const breakdown = {
        1: 0,
        2: 0,
        3: 0,
        4: 0,
        5: 0,
    };
    let sum = 0;
    for (const r of rows) {
        const bucket = Math.min(5, Math.max(1, Math.round(r.rating)));
        breakdown[bucket] += 1;
        sum += r.rating;
    }
    const count = rows.length;
    const avg = count > 0 ? Number((sum / count).toFixed(2)) : 0;
    await Book.findByIdAndUpdate(bookId, {
        $set: { ratingAvg: avg, ratingCount: count, ratingBreakdown: breakdown },
    });
}
async function run() {
    const env = getEnv();
    const includeDemo = forceWithDemo || (!forceCoreOnly && env.NODE_ENV !== 'production');
    console.log(`[seed] Environment: ${env.NODE_ENV}`);
    console.log(`[seed] Mode: ${isDryRun ? 'DRY-RUN (no writes)' : 'APPLY'}`);
    console.log(`[seed] Scope: ${includeDemo ? 'Core + Demo Data (all modules)' : 'Core Only (pass --with-demo to include sample data)'}`);
    const stats = {
        settings: 'unchanged',
        rolesCreated: 0,
        rolesSkipped: 0,
        adminStatus: 'skipped',
        subAdminsCreated: 0,
        authorsCreated: 0,
        usersCreated: 0,
        booksCreated: 0,
        ordersCreated: 0,
        invoicesCreated: 0,
        readingListCreated: 0,
        wishlistCreated: 0,
        reviewsCreated: 0,
        payoutsCreated: 0,
        revenueCreated: 0,
        enquiriesCreated: 0,
        newsletterCreated: 0,
        auditLogsCreated: 0,
    };
    const generatedCredentials = [];
    await connectDB();
    // ── 1. Global Site Settings ──────────────────────────────────────
    const settings = isDryRun ? null : await getOrCreateSiteSettings();
    stats.settings = isDryRun ? 'would ensure global SiteSettings' : 'ensured';
    // ── 2. RBAC System & Starter Roles ───────────────────────────────
    const roleIdBySlug = new Map();
    if (isDryRun) {
        const existingSuper = await Role.findOne({ slug: 'super-admin' }).select('_id').lean();
        if (existingSuper)
            roleIdBySlug.set('super-admin', existingSuper._id);
        stats.rolesSkipped += 1;
    }
    else {
        const superRole = await ensureSuperAdminRole();
        roleIdBySlug.set('super-admin', superRole._id);
    }
    for (const roleDef of CUSTOM_ROLES) {
        const existingRole = await Role.findOne({ slug: roleDef.slug }).select('_id').lean();
        if (existingRole) {
            roleIdBySlug.set(roleDef.slug, existingRole._id);
            stats.rolesSkipped += 1;
            continue;
        }
        if (!isDryRun) {
            const createdRole = await Role.create({
                name: roleDef.name,
                slug: roleDef.slug,
                description: roleDef.description,
                isSystem: false,
                isActive: true,
                permissions: roleDef.permissions,
            });
            roleIdBySlug.set(roleDef.slug, createdRole._id);
        }
        stats.rolesCreated += 1;
    }
    // ── 3. Bootstrap Super Admin (strictly from .env) ────────────────
    let seededAdminId = null;
    let seededAdminEmail = 'admin@thebookweave.com';
    const superRoleId = roleIdBySlug.get('super-admin') || null;
    if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length >= 8) {
        const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
        seededAdminEmail = adminEmail;
        const existingAdmin = await Admin.findOne({ email: adminEmail });
        if (existingAdmin) {
            seededAdminId = existingAdmin._id;
            if (!isDryRun && superRoleId && (!existingAdmin.roleId || !existingAdmin.isSuperAdmin)) {
                existingAdmin.roleId = superRoleId;
                existingAdmin.isSuperAdmin = true;
                if (!existingAdmin.avatarColor)
                    existingAdmin.avatarColor = pickAvatarColor(adminEmail);
                await existingAdmin.save();
                stats.adminStatus = `existing "${adminEmail}" linked to Super Admin role`;
            }
            else {
                stats.adminStatus = `exists ("${adminEmail}", password untouched)`;
            }
        }
        else if (isDryRun) {
            stats.adminStatus = `would create Super Admin "${adminEmail}"`;
        }
        else {
            const created = await Admin.create({
                name: 'Administrator',
                email: adminEmail,
                passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
                role: 'super_admin',
                roleId: superRoleId,
                isSuperAdmin: true,
                isActive: true,
                avatarColor: pickAvatarColor(adminEmail),
                tokenVersion: 0,
            });
            seededAdminId = created._id;
            stats.adminStatus = `created Super Admin "${adminEmail}"`;
        }
    }
    else {
        stats.adminStatus = 'skipped (set ADMIN_EMAIL and ADMIN_PASSWORD >= 8 chars in .env)';
    }
    if (!includeDemo) {
        console.log('[seed] Summary:', JSON.stringify(stats, null, 2));
        return;
    }
    // ── 4. Demo Sub-Admins (random passwords, printed once) ──────────
    for (const sa of DEMO_SUBADMINS) {
        const exists = await Admin.exists({ email: sa.email });
        if (exists)
            continue;
        if (isDryRun) {
            stats.subAdminsCreated += 1;
            continue;
        }
        const generatedPassword = crypto.randomBytes(12).toString('base64url');
        await Admin.create({
            name: sa.name,
            email: sa.email,
            passwordHash: await bcrypt.hash(generatedPassword, 12),
            mobilePrefix: sa.mobilePrefix,
            mobile: sa.mobile,
            role: 'editor',
            roleId: roleIdBySlug.get(sa.roleSlug) || null,
            isSuperAdmin: false,
            isActive: true,
            avatarColor: pickAvatarColor(sa.email),
            createdBy: seededAdminId,
            tokenVersion: 0,
        });
        generatedCredentials.push({ label: `Sub-Admin (${sa.roleSlug})`, email: sa.email, password: generatedPassword });
        stats.subAdminsCreated += 1;
    }
    // ── 5. Demo Authors ──────────────────────────────────────────────
    const authorBySlug = new Map();
    for (const a of DEMO_AUTHORS) {
        let doc = await Author.findOne({ slug: a.slug });
        if (!doc) {
            if (isDryRun) {
                stats.authorsCreated += 1;
                continue;
            }
            doc = await Author.create({
                name: a.name,
                slug: a.slug,
                designation: a.designation,
                bio: a.bio,
                websiteUrl: a.websiteUrl,
                socialLinks: { ...a.socialLinks },
                payoutDetails: { ...a.payoutDetails },
                isFeatured: a.isFeatured,
                profileImage: a.profileImage,
            });
            stats.authorsCreated += 1;
        }
        authorBySlug.set(a.slug, { id: doc._id, name: doc.name });
    }
    // ── 6. Demo Users (Readers + Author Studio Accounts) ─────────────
    const userByKey = new Map();
    for (const u of DEMO_USERS) {
        let doc = await User.findOne({ email: u.email });
        if (!doc) {
            if (isDryRun) {
                stats.usersCreated += 1;
                continue;
            }
            const linkedAuthor = u.authorSlug ? authorBySlug.get(u.authorSlug) : undefined;
            const generatedPassword = crypto.randomBytes(12).toString('base64url');
            doc = await User.create({
                name: u.name,
                email: u.email,
                passwordHash: await bcrypt.hash(generatedPassword, 12),
                phone: u.phone,
                avatarColor: pickAvatarColor(u.email),
                isAuthor: u.isAuthor,
                authorProfileId: linkedAuthor?.id || null,
                preferredLocale: u.preferredLocale,
                preferredCurrency: u.preferredCurrency,
                emailVerified: u.emailVerified,
                isBlocked: u.isBlocked,
            });
            if (linkedAuthor) {
                await Author.updateOne({ _id: linkedAuthor.id, userId: null }, { $set: { userId: doc._id } });
            }
            generatedCredentials.push({
                label: u.isAuthor ? 'Demo Author User' : 'Demo Reader User',
                email: u.email,
                password: generatedPassword,
            });
            stats.usersCreated += 1;
        }
        else if (!isDryRun && u.authorSlug) {
            const linkedAuthor = authorBySlug.get(u.authorSlug);
            if (linkedAuthor && !doc.authorProfileId) {
                doc.isAuthor = true;
                doc.authorProfileId = linkedAuthor.id;
                await doc.save();
            }
            if (linkedAuthor) {
                await Author.updateOne({ _id: linkedAuthor.id, userId: null }, { $set: { userId: doc._id } });
            }
        }
        userByKey.set(u.key, {
            id: doc._id,
            name: doc.name,
            email: doc.email,
            phone: u.phone,
            billing: u.billing,
        });
    }
    // ── 7. Demo Books (all editorial workflow statuses) ──────────────
    // Ensure the Book text index does not use `language` as MongoDB's `language_override`
    // (otherwise non-MongoDB codes like `hi` fail with "language override unsupported: hi").
    if (!isDryRun) {
        try {
            const existingIndexes = await Book.collection.indexes();
            const legacyTextIdx = existingIndexes.find((idx) => idx.name &&
                idx.key &&
                idx.key._fts === 'text' &&
                idx.language_override !== 'textSearchLanguage');
            if (legacyTextIdx?.name) {
                await Book.collection.dropIndex(legacyTextIdx.name);
                await Book.createIndexes();
                console.log(`[seed] Recreated Book text index "${legacyTextIdx.name}" with language_override="textSearchLanguage".`);
            }
        }
        catch (err) {
            if (err?.codeName !== 'NamespaceNotFound' && err?.code !== 26) {
                throw err;
            }
        }
    }
    const bookBySlug = new Map();
    const now = new Date();
    for (const b of DEMO_BOOKS) {
        let doc = await Book.findOne({ slug: b.slug });
        if (!doc) {
            if (isDryRun) {
                stats.booksCreated += 1;
                continue;
            }
            const authorInfo = authorBySlug.get(b.authorSlug);
            const submittedUser = b.submittedByUserKey ? userByKey.get(b.submittedByUserKey) : undefined;
            const hasSubmitted = ['submitted', 'under_review', 'changes_requested', 'approved', 'published'].includes(b.publishingStatus);
            const hasReview = ['under_review', 'changes_requested', 'approved', 'published'].includes(b.publishingStatus);
            doc = await Book.create({
                title: b.title,
                subtitle: b.subtitle,
                slug: b.slug,
                author: authorInfo?.name || 'BookWeave Author',
                authorRef: authorInfo?.id || null,
                submittedByUserId: submittedUser?.id || null,
                genres: [...b.genres],
                language: b.language,
                description: b.description,
                isbn: b.isbn,
                pageCount: b.pageCount,
                publicationYear: b.publicationYear,
                edition: b.edition,
                coverImage: b.coverImage,
                physicalLinks: b.physicalLinks.map((l) => ({ ...l, clickCount: 0 })),
                isFree: b.isFree,
                baseCurrency: 'INR',
                priceMinor: b.priceMinor,
                royaltyRatePercent: b.royaltyRatePercent,
                publishingStatus: b.publishingStatus,
                reviewNotes: b.reviewNotes,
                reviewedByAdminId: hasReview ? seededAdminId : null,
                reviewedAt: hasReview ? now : null,
                submittedAt: hasSubmitted ? now : null,
                isPublished: b.isPublished,
                publishedAt: b.isPublished ? now : null,
                viewCount: b.viewCount,
                purchaseCount: b.purchaseCount,
                metaTitle: b.metaTitle,
                metaDescription: b.metaDescription,
            });
            stats.booksCreated += 1;
        }
        bookBySlug.set(b.slug, {
            id: doc._id,
            title: doc.title,
            author: doc.author,
            slug: doc.slug || b.slug,
            priceMinor: doc.priceMinor,
            isFree: doc.isFree,
            pageCount: doc.pageCount,
            authorId: doc.authorRef || null,
            royaltyRatePercent: doc.royaltyRatePercent ?? 70,
        });
    }
    // ── 8. Demo Orders, Invoices & Order-Auto Revenue ────────────────
    const [thisMonth, prevMonth] = currentAndPreviousMonths();
    const sellerSnapshot = {
        legalName: settings?.sellerLegalName || 'BookWeave Publication',
        email: settings?.sellerEmail || 'contact@thebookweave.com',
        address: settings?.sellerAddress || 'India',
        gstin: settings?.sellerGstin || '',
    };
    const demoOrders = [
        {
            idempotencyKey: 'seed-order-001',
            userKey: 'priya',
            bookSlug: 'letters-from-the-monsoon-porch',
            currency: 'INR',
            paymentProvider: 'manual',
            paymentStatus: 'paid',
            paymentRef: 'UPI-SEED-2026001',
            notes: 'Seeded paid order — confirmed manually.',
            periodMonth: prevMonth,
        },
        {
            idempotencyKey: 'seed-order-002',
            userKey: 'priya',
            bookSlug: 'ink-and-banyan-shadows',
            currency: 'INR',
            paymentProvider: 'free',
            paymentStatus: 'paid',
            paymentRef: 'FREE-EDITION',
            notes: 'Seeded free eBook claim.',
            periodMonth: prevMonth,
        },
        {
            idempotencyKey: 'seed-order-003',
            userKey: 'arjun',
            bookSlug: 'khamosh-galiyon-ki-dhoop',
            currency: 'INR',
            paymentProvider: 'manual',
            paymentStatus: 'paid',
            paymentRef: 'BANK-SEED-2026003',
            notes: 'Seeded Hindi eBook paid order.',
            periodMonth: thisMonth,
        },
        {
            idempotencyKey: 'seed-order-004',
            userKey: 'elena',
            bookSlug: 'the-patient-craft-of-writing',
            currency: 'USD',
            paymentProvider: 'disabled',
            paymentStatus: 'reserved',
            paymentRef: '',
            notes: 'Seeded international reservation awaiting online payments launch.',
            periodMonth: thisMonth,
        },
        {
            idempotencyKey: 'seed-order-005',
            userKey: 'arjun',
            bookSlug: 'notes-from-small-libraries',
            currency: 'INR',
            paymentProvider: 'disabled',
            paymentStatus: 'pending_payment',
            paymentRef: '',
            notes: 'Seeded order awaiting payment confirmation.',
            periodMonth: thisMonth,
        },
        {
            idempotencyKey: 'seed-order-006',
            userKey: 'elena',
            bookSlug: 'letters-from-the-monsoon-porch',
            currency: 'INR',
            paymentProvider: 'disabled',
            paymentStatus: 'cancelled',
            paymentRef: '',
            notes: 'Seeded cancelled duplicate order.',
            periodMonth: prevMonth,
        },
    ];
    const orderIdByKey = new Map();
    for (const ord of demoOrders) {
        const existingOrder = await Order.findOne({ idempotencyKey: ord.idempotencyKey });
        if (existingOrder) {
            orderIdByKey.set(ord.idempotencyKey, existingOrder._id);
            continue;
        }
        const userInfo = userByKey.get(ord.userKey);
        const bookInfo = bookBySlug.get(ord.bookSlug);
        if (!userInfo || !bookInfo) {
            if (isDryRun) {
                stats.ordersCreated += 1;
                if (ord.paymentStatus === 'paid')
                    stats.invoicesCreated += 1;
                if (ord.paymentStatus === 'paid' && !ord.bookSlug.includes('banyan'))
                    stats.revenueCreated += 1;
            }
            continue;
        }
        const rate = ord.currency === 'INR' ? 1 : DEFAULT_EXCHANGE_RATES[ord.currency];
        const unitPriceMinor = bookInfo.isFree
            ? 0
            : ord.currency === 'INR'
                ? bookInfo.priceMinor
                : Math.max(1, Math.round(bookInfo.priceMinor * rate));
        if (isDryRun) {
            stats.ordersCreated += 1;
            if (ord.paymentStatus === 'paid')
                stats.invoicesCreated += 1;
            if (ord.paymentStatus === 'paid' && unitPriceMinor > 0 && bookInfo.authorId) {
                stats.revenueCreated += 1;
            }
            continue;
        }
        const orderNumber = await getNextSequence('BW-ORD', 'order');
        const paidAt = ord.paymentStatus === 'paid' ? now : null;
        const createdOrder = await Order.create({
            orderNumber,
            userId: userInfo.id,
            items: [
                {
                    bookId: bookInfo.id,
                    titleSnapshot: bookInfo.title,
                    authorSnapshot: bookInfo.author,
                    slugSnapshot: bookInfo.slug,
                    unitPriceMinor,
                    currency: ord.currency,
                    quantity: 1,
                },
            ],
            currency: ord.currency,
            exchangeRateToINR: rate,
            subtotalMinor: unitPriceMinor,
            taxLabel: settings?.taxLabel || 'GST',
            taxRatePercent: 0,
            taxAmountMinor: 0,
            discountMinor: 0,
            totalMinor: unitPriceMinor,
            billingDetails: {
                name: userInfo.name,
                email: userInfo.email,
                phone: userInfo.phone,
                ...userInfo.billing,
            },
            paymentProvider: ord.paymentProvider,
            paymentStatus: ord.paymentStatus,
            providerOrderId: '',
            providerPaymentId: ord.paymentRef,
            idempotencyKey: ord.idempotencyKey,
            paidAt,
            adminFulfilledBy: ord.paymentStatus === 'paid' && ord.paymentProvider === 'manual' ? seededAdminId : null,
            notes: ord.notes,
        });
        orderIdByKey.set(ord.idempotencyKey, createdOrder._id);
        stats.ordersCreated += 1;
        if (ord.paymentStatus === 'paid') {
            const existingInvoice = await Invoice.exists({ orderId: createdOrder._id });
            if (!existingInvoice) {
                const invoiceNumber = await getNextSequence('BW-INV', 'invoice');
                await Invoice.create({
                    invoiceNumber,
                    orderId: createdOrder._id,
                    orderNumber: createdOrder.orderNumber,
                    userId: userInfo.id,
                    issuedAt: paidAt || now,
                    currency: ord.currency,
                    sellerSnapshot,
                    buyerSnapshot: {
                        name: userInfo.name,
                        email: userInfo.email,
                        phone: userInfo.phone,
                        ...userInfo.billing,
                    },
                    lineItems: [
                        {
                            title: bookInfo.title,
                            author: bookInfo.author,
                            quantity: 1,
                            unitPriceMinor,
                        },
                    ],
                    subtotalMinor: unitPriceMinor,
                    taxLabel: settings?.taxLabel || 'GST',
                    taxRatePercent: 0,
                    taxAmountMinor: 0,
                    discountMinor: 0,
                    totalMinor: unitPriceMinor,
                    paymentReference: ord.paymentRef || 'FREE-EDITION',
                    status: 'issued',
                });
                stats.invoicesCreated += 1;
            }
            // Auto-linked RevenueEntry for paid non-free orders
            if (unitPriceMinor > 0 && bookInfo.authorId) {
                const royaltyMinor = calculateRoyaltyMinor(unitPriceMinor, bookInfo.royaltyRatePercent);
                const existingRev = await RevenueEntry.exists({ orderId: createdOrder._id });
                if (!existingRev) {
                    await RevenueEntry.create({
                        authorId: bookInfo.authorId,
                        bookId: bookInfo.id,
                        periodMonth: ord.periodMonth,
                        channel: 'bookweave_pdf',
                        source: 'order_auto',
                        orderId: createdOrder._id,
                        unitsSold: 1,
                        currency: ord.currency,
                        grossAmountMinor: unitPriceMinor,
                        platformFeeMinor: Math.max(0, unitPriceMinor - royaltyMinor),
                        royaltyRatePercent: bookInfo.royaltyRatePercent,
                        royaltyAmountMinor: royaltyMinor,
                        status: 'accrued',
                        notes: `Auto-recorded from seeded order ${createdOrder.orderNumber}.`,
                    });
                    stats.revenueCreated += 1;
                }
            }
        }
    }
    // ── 9. Demo Reading List (all 3 shelves + progress & bookmarks) ──
    const demoReadingList = [
        {
            userKey: 'priya',
            bookSlug: 'letters-from-the-monsoon-porch',
            shelf: 'currently_reading',
            isOwned: true,
            lastPage: 84,
            totalPages: 214,
            percentComplete: 39,
            bookmarks: [
                { page: 28, label: 'Letter from Grandmother' },
                { page: 84, label: 'Monsoon evening on the verandah' },
            ],
            lastReadAt: now,
        },
        {
            userKey: 'priya',
            bookSlug: 'ink-and-banyan-shadows',
            shelf: 'finished',
            isOwned: true,
            lastPage: 112,
            totalPages: 112,
            percentComplete: 100,
            bookmarks: [{ page: 64, label: 'Morning train poem' }],
            lastReadAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
        },
        {
            userKey: 'priya',
            bookSlug: 'the-patient-craft-of-writing',
            shelf: 'want_to_read',
            isOwned: false,
            lastPage: 1,
            totalPages: 248,
            percentComplete: 0,
            bookmarks: [],
            lastReadAt: null,
        },
        {
            userKey: 'arjun',
            bookSlug: 'khamosh-galiyon-ki-dhoop',
            shelf: 'currently_reading',
            isOwned: true,
            lastPage: 42,
            totalPages: 168,
            percentComplete: 25,
            bookmarks: [{ page: 42, label: 'बनारस वाली कहानी' }],
            lastReadAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        },
        {
            userKey: 'arjun',
            bookSlug: 'notes-from-small-libraries',
            shelf: 'want_to_read',
            isOwned: false,
            lastPage: 1,
            totalPages: 186,
            percentComplete: 0,
            bookmarks: [],
            lastReadAt: null,
        },
        {
            userKey: 'elena',
            bookSlug: 'the-patient-craft-of-writing',
            shelf: 'want_to_read',
            isOwned: false,
            lastPage: 1,
            totalPages: 248,
            percentComplete: 0,
            bookmarks: [],
            lastReadAt: null,
        },
    ];
    for (const rl of demoReadingList) {
        const userInfo = userByKey.get(rl.userKey);
        const bookInfo = bookBySlug.get(rl.bookSlug);
        if (!userInfo || !bookInfo) {
            if (isDryRun)
                stats.readingListCreated += 1;
            continue;
        }
        const exists = await ReadingList.exists({ userId: userInfo.id, bookId: bookInfo.id });
        if (exists)
            continue;
        if (!isDryRun) {
            await ReadingList.create({
                userId: userInfo.id,
                bookId: bookInfo.id,
                shelf: rl.shelf,
                isOwned: rl.isOwned,
                lastPage: rl.lastPage,
                totalPages: rl.totalPages,
                percentComplete: rl.percentComplete,
                bookmarks: rl.bookmarks,
                lastReadAt: rl.lastReadAt,
            });
        }
        stats.readingListCreated += 1;
    }
    // ── 10. Demo Wishlist ────────────────────────────────────────────
    const demoWishlists = [
        { userKey: 'priya', bookSlug: 'notes-from-small-libraries' },
        { userKey: 'priya', bookSlug: 'khamosh-galiyon-ki-dhoop' },
        { userKey: 'arjun', bookSlug: 'the-patient-craft-of-writing' },
        { userKey: 'elena', bookSlug: 'letters-from-the-monsoon-porch' },
    ];
    for (const w of demoWishlists) {
        const userInfo = userByKey.get(w.userKey);
        const bookInfo = bookBySlug.get(w.bookSlug);
        if (!userInfo || !bookInfo) {
            if (isDryRun)
                stats.wishlistCreated += 1;
            continue;
        }
        const exists = await Wishlist.exists({ userId: userInfo.id, bookId: bookInfo.id });
        if (exists)
            continue;
        if (!isDryRun) {
            await Wishlist.create({ userId: userInfo.id, bookId: bookInfo.id });
        }
        stats.wishlistCreated += 1;
    }
    // ── 11. Demo Reviews (approved, pending, hidden) ─────────────────
    const seedReviews = [
        {
            userKey: 'priya',
            bookSlug: 'letters-from-the-monsoon-porch',
            rating: 5,
            title: 'Warm, unhurried storytelling',
            body: 'The linked letters feel remarkably intimate. A wonderful read for a quiet rainy weekend.',
            isVerifiedPurchase: true,
            status: 'approved',
            helpfulUserKeys: ['arjun', 'elena'],
        },
        {
            userKey: 'priya',
            bookSlug: 'the-patient-craft-of-writing',
            rating: 5,
            title: 'Clear and reassuring for first-time authors',
            body: 'Finally a publishing guide that respects the writer instead of drowning you in jargon.',
            isVerifiedPurchase: true,
            status: 'approved',
            helpfulUserKeys: ['elena'],
        },
        {
            userKey: 'arjun',
            bookSlug: 'khamosh-galiyon-ki-dhoop',
            rating: 5,
            title: 'दिल को छू जाने वाली कहानियाँ',
            body: 'हर कहानी अपने आप में एक पूरा शहर समेटे हुए है। भाषा बेहद सरल और भावपूर्ण है।',
            isVerifiedPurchase: true,
            status: 'approved',
            helpfulUserKeys: ['priya'],
        },
        {
            userKey: 'elena',
            bookSlug: 'letters-from-the-monsoon-porch',
            rating: 4,
            title: 'Atmospheric coastal fiction',
            body: 'Loved the sense of place and gentle family rhythms. A couple of middle letters lingered wonderfully.',
            isVerifiedPurchase: true,
            status: 'approved',
        },
        {
            userKey: 'arjun',
            bookSlug: 'notes-from-small-libraries',
            rating: 4,
            title: 'Pending moderation sample review',
            body: 'A lovely tribute to small-town reading rooms. Submitted for the editorial moderation queue.',
            isVerifiedPurchase: false,
            status: 'pending',
        },
        {
            userKey: 'elena',
            bookSlug: 'ink-and-banyan-shadows',
            rating: 3,
            title: 'Short sample review (hidden)',
            body: 'Enjoyed a few verses, though the pacing felt brief.',
            isVerifiedPurchase: false,
            status: 'hidden',
            moderationNote: 'Hidden sample review to verify moderation filter tabs.',
        },
    ];
    const touchedBookIds = new Set();
    for (const r of seedReviews) {
        const userInfo = userByKey.get(r.userKey);
        const bookInfo = bookBySlug.get(r.bookSlug);
        if (!userInfo || !bookInfo) {
            if (isDryRun)
                stats.reviewsCreated += 1;
            continue;
        }
        const exists = await Review.exists({ userId: userInfo.id, bookId: bookInfo.id });
        if (exists)
            continue;
        if (!isDryRun) {
            const helpfulUserIds = (r.helpfulUserKeys || [])
                .map((k) => userByKey.get(k)?.id)
                .filter((id) => Boolean(id));
            await Review.create({
                userId: userInfo.id,
                bookId: bookInfo.id,
                rating: r.rating,
                title: r.title,
                body: r.body,
                isVerifiedPurchase: r.isVerifiedPurchase,
                helpfulUserIds,
                status: r.status,
                moderationNote: r.moderationNote || '',
            });
            touchedBookIds.add(String(bookInfo.id));
        }
        stats.reviewsCreated += 1;
    }
    if (!isDryRun) {
        for (const bid of touchedBookIds) {
            await recalculateBookRating(new mongoose.Types.ObjectId(bid));
        }
    }
    // ── 12. Demo Payouts (paid, processing, pending) ─────────────────
    const demoPayouts = [
        {
            key: 'meera_paid',
            authorSlug: 'meera-kulkarni',
            periodLabel: monthLabel(prevMonth),
            amountMinor: calculateRoyaltyMinor(18 * 24900, 70),
            method: 'bank_transfer',
            reference: 'NEFT-BW-2026-001',
            status: 'paid',
            notes: 'Monthly digital royalty settlement completed.',
        },
        {
            key: 'ananya_processing',
            authorSlug: 'ananya-deshmukh',
            periodLabel: monthLabel(thisMonth),
            amountMinor: calculateRoyaltyMinor(12 * 29900, 70),
            method: 'bank_transfer',
            reference: 'NEFT-BW-2026-002',
            status: 'processing',
            notes: 'Batch initiated with bank for Amazon paperback royalties.',
        },
        {
            key: 'vikram_pending',
            authorSlug: 'vikram-joshi',
            periodLabel: monthLabel(thisMonth),
            amountMinor: calculateRoyaltyMinor(15 * 18900, 70),
            method: 'upi',
            reference: '',
            status: 'pending',
            notes: 'Queued for upcoming UPI settlement cycle.',
        },
    ];
    const payoutIdByKey = new Map();
    for (const p of demoPayouts) {
        const authorInfo = authorBySlug.get(p.authorSlug);
        if (!authorInfo) {
            if (isDryRun)
                stats.payoutsCreated += 1;
            continue;
        }
        let doc = await Payout.findOne({ authorId: authorInfo.id, periodLabel: p.periodLabel });
        if (!doc) {
            if (isDryRun) {
                stats.payoutsCreated += 1;
                continue;
            }
            const payoutNumber = await getNextSequence('BW-PAY', 'payout');
            doc = await Payout.create({
                payoutNumber,
                authorId: authorInfo.id,
                periodLabel: p.periodLabel,
                currency: 'INR',
                amountMinor: p.amountMinor,
                method: p.method,
                reference: p.reference,
                status: p.status,
                paidAt: p.status === 'paid' ? now : null,
                notes: p.notes,
                processedByAdminId: seededAdminId,
            });
            stats.payoutsCreated += 1;
        }
        payoutIdByKey.set(p.key, doc._id);
    }
    // ── 13. Demo Manual Revenue Entries (all 5 channels & 3 statuses) ─
    const seedRevenue = [
        {
            bookSlug: 'letters-from-the-monsoon-porch',
            periodMonth: prevMonth,
            channel: 'bookweave_pdf',
            unitsSold: 18,
            grossAmountMinor: 18 * 24900,
            status: 'paid',
            payoutKey: 'meera_paid',
            notes: 'Monthly BookWeave digital edition settlement (seeded).',
        },
        {
            bookSlug: 'the-patient-craft-of-writing',
            periodMonth: thisMonth,
            channel: 'amazon',
            unitsSold: 12,
            grossAmountMinor: 12 * 29900,
            status: 'included_in_payout',
            payoutKey: 'ananya_processing',
            notes: 'External Amazon paperback sales update (seeded).',
        },
        {
            bookSlug: 'notes-from-small-libraries',
            periodMonth: thisMonth,
            channel: 'flipkart',
            unitsSold: 7,
            grossAmountMinor: 7 * 19900,
            status: 'accrued',
            notes: 'External Flipkart paperback sales update (seeded).',
        },
        {
            bookSlug: 'khamosh-galiyon-ki-dhoop',
            periodMonth: thisMonth,
            channel: 'direct_print',
            unitsSold: 15,
            grossAmountMinor: 15 * 18900,
            status: 'included_in_payout',
            payoutKey: 'vikram_pending',
            notes: 'Direct bookstore and book-fair print sales (seeded).',
        },
        {
            bookSlug: 'letters-from-the-monsoon-porch',
            periodMonth: thisMonth,
            channel: 'other',
            unitsSold: 4,
            grossAmountMinor: 4 * 24900,
            status: 'accrued',
            notes: 'Institutional bulk reading room license (seeded).',
        },
    ];
    for (const rev of seedRevenue) {
        const bookInfo = bookBySlug.get(rev.bookSlug);
        if (!bookInfo || !bookInfo.authorId) {
            if (isDryRun)
                stats.revenueCreated += 1;
            continue;
        }
        const existingRev = await RevenueEntry.findOne({
            authorId: bookInfo.authorId,
            bookId: bookInfo.id,
            periodMonth: rev.periodMonth,
            channel: rev.channel,
            source: 'manual_admin',
        });
        if (existingRev) {
            // Non-destructive: only attach payoutId if still unlinked
            const linkedPayoutId = rev.payoutKey ? payoutIdByKey.get(rev.payoutKey) : undefined;
            if (!isDryRun && linkedPayoutId && !existingRev.payoutId) {
                existingRev.payoutId = linkedPayoutId;
                await existingRev.save();
            }
            continue;
        }
        if (!isDryRun) {
            const royaltyMinor = calculateRoyaltyMinor(rev.grossAmountMinor, bookInfo.royaltyRatePercent);
            const linkedPayoutId = rev.payoutKey ? payoutIdByKey.get(rev.payoutKey) || null : null;
            // Use updateOne/$setOnInsert so `orderId` is omitted instead of defaulting to `null`
            // (avoids collisions on sparse unique index `orderId_1`).
            await RevenueEntry.updateOne({
                authorId: bookInfo.authorId,
                bookId: bookInfo.id,
                periodMonth: rev.periodMonth,
                channel: rev.channel,
                source: 'manual_admin',
            }, {
                $setOnInsert: {
                    authorId: bookInfo.authorId,
                    bookId: bookInfo.id,
                    periodMonth: rev.periodMonth,
                    channel: rev.channel,
                    source: 'manual_admin',
                    unitsSold: rev.unitsSold,
                    currency: 'INR',
                    grossAmountMinor: rev.grossAmountMinor,
                    platformFeeMinor: Math.max(0, rev.grossAmountMinor - royaltyMinor),
                    royaltyRatePercent: bookInfo.royaltyRatePercent,
                    royaltyAmountMinor: royaltyMinor,
                    status: rev.status,
                    payoutId: linkedPayoutId,
                    notes: rev.notes,
                    enteredByAdminId: seededAdminId,
                },
            }, { upsert: true });
        }
        stats.revenueCreated += 1;
    }
    // ── 14. Demo Enquiries (all 4 statuses, en/hi) ───────────────────
    for (const enq of DEMO_ENQUIRIES) {
        const exists = await Enquiry.exists({ email: enq.email, bookTitle: enq.bookTitle });
        if (exists)
            continue;
        if (!isDryRun) {
            await Enquiry.create({
                authorName: enq.authorName,
                email: enq.email,
                phone: enq.phone,
                bookTitle: enq.bookTitle,
                genre: enq.genre,
                manuscriptStatus: enq.manuscriptStatus,
                services: [...enq.services],
                message: enq.message,
                status: enq.status,
                adminNotes: enq.adminNotes,
                assignedAdminId: enq.status === 'new' ? null : seededAdminId,
                locale: enq.locale,
            });
        }
        stats.enquiriesCreated += 1;
    }
    // ── 15. Demo Newsletter Subscribers (en/hi, active/unsubscribed) ─
    for (const sub of DEMO_NEWSLETTER) {
        const exists = await NewsletterSubscriber.exists({ email: sub.email });
        if (exists)
            continue;
        if (!isDryRun) {
            await NewsletterSubscriber.updateOne({ email: sub.email }, {
                $setOnInsert: {
                    email: sub.email,
                    locale: sub.locale,
                    source: sub.source,
                    isActive: sub.isActive,
                    unsubscribedAt: sub.isActive ? null : new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
                },
            }, { upsert: true });
        }
        stats.newsletterCreated += 1;
    }
    // ── 16. Demo Audit Logs (across admin modules) ───────────────────
    const demoAuditLogs = [
        {
            action: 'settings.update',
            entityType: 'settings',
            entityId: settings ? String(settings._id) : 'global',
            summary: 'Initialized global site, royalty, and SEO defaults',
            after: { defaultRoyaltyPercent: 70, paymentMode: 'disabled' },
        },
        {
            action: 'book.create',
            entityType: 'book',
            entityId: bookBySlug.get('letters-from-the-monsoon-porch')?.id
                ? String(bookBySlug.get('letters-from-the-monsoon-porch').id)
                : '',
            summary: 'Created book "Letters from the Monsoon Porch"',
            after: { slug: 'letters-from-the-monsoon-porch', isPublished: true },
        },
        {
            action: 'book.status_change',
            entityType: 'book',
            entityId: bookBySlug.get('echoes-of-deccan-stone')?.id
                ? String(bookBySlug.get('echoes-of-deccan-stone').id)
                : '',
            summary: 'Moved "Echoes of Deccan Stone" to approved status',
            before: { publishingStatus: 'under_review' },
            after: { publishingStatus: 'approved' },
        },
        {
            action: 'book.status_change',
            entityType: 'book',
            entityId: bookBySlug.get('quiet-rivers-first-draft')?.id
                ? String(bookBySlug.get('quiet-rivers-first-draft').id)
                : '',
            summary: 'Requested revisions on "Quiet Rivers (Working Cut)"',
            before: { publishingStatus: 'under_review' },
            after: { publishingStatus: 'changes_requested' },
        },
        {
            action: 'order.mark_paid',
            entityType: 'order',
            entityId: orderIdByKey.get('seed-order-001') ? String(orderIdByKey.get('seed-order-001')) : '',
            summary: 'Confirmed payment for seeded order (Letters from the Monsoon Porch)',
            after: { paymentStatus: 'paid', paymentProvider: 'manual' },
        },
        {
            action: 'revenue.create',
            entityType: 'revenue',
            entityId: '',
            summary: `Added monthly revenue entry (${thisMonth}, direct_print, units: 15)`,
            after: { channel: 'direct_print', unitsSold: 15 },
        },
        {
            action: 'payout.create',
            entityType: 'payout',
            entityId: payoutIdByKey.get('meera_paid') ? String(payoutIdByKey.get('meera_paid')) : '',
            summary: `Recorded paid author payout for Meera Kulkarni (${monthLabel(prevMonth)})`,
            after: { status: 'paid', method: 'bank_transfer' },
        },
        {
            action: 'user.create',
            entityType: 'user',
            entityId: userByKey.get('meera_author')?.id ? String(userByKey.get('meera_author').id) : '',
            summary: 'Linked demo Author Studio account for Meera Kulkarni',
            after: { isAuthor: true },
        },
    ];
    for (const log of demoAuditLogs) {
        const exists = await AuditLog.exists({
            action: log.action,
            entityType: log.entityType,
            summary: log.summary,
        });
        if (exists)
            continue;
        if (!isDryRun) {
            await AuditLog.create({
                adminId: seededAdminId,
                adminEmail: seededAdminEmail,
                action: log.action,
                entityType: log.entityType,
                entityId: log.entityId,
                summary: log.summary,
                before: 'before' in log ? log.before : null,
                after: log.after,
                ip: '127.0.0.1',
                userAgent: 'bookweave-seed/2.0',
            });
        }
        stats.auditLogsCreated += 1;
    }
    if (generatedCredentials.length > 0) {
        console.log('\n[seed] Generated demo credentials (save now — shown once):');
        for (const c of generatedCredentials) {
            console.log(`  - ${c.label}: ${c.email}  /  ${c.password}`);
        }
        console.log('');
    }
    console.log('[seed] Completed successfully:', JSON.stringify(stats, null, 2));
}
run()
    .catch((err) => {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
})
    .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
        await disconnectDB();
    }
});
//# sourceMappingURL=seed.js.map