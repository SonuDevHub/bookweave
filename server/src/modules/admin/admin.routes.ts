import { Router } from 'express'
import { requireAdmin, requirePermission } from '../../middleware/adminAuth.js'
import dashboardRoutes from './dashboard/dashboard.routes.js'
import adminBooksRoutes from './books/adminBooks.routes.js'
import adminAuthorsRoutes from './authors/adminAuthors.routes.js'
import adminEnquiriesRoutes from './enquiries/adminEnquiries.routes.js'
import adminRevenueRoutes from './revenue/adminRevenue.routes.js'
import adminPayoutsRoutes from './payouts/adminPayouts.routes.js'
import adminOrdersRoutes from './orders/adminOrders.routes.js'
import { exportAdminInvoicePdf } from './orders/adminOrders.controller.js'
import adminReviewsRoutes from './reviews/adminReviews.routes.js'
import adminUsersRoutes from './users/adminUsers.routes.js'
import rolesRoutes from './roles/roles.routes.js'
import subadminsRoutes from './subadmins/subadmins.routes.js'
import adminNewsletterRoutes from './newsletter/adminNewsletter.routes.js'
import settingsRoutes from './settings/settings.routes.js'
import auditLogsRoutes from './audit-logs/auditLogs.routes.js'

const router = Router()

router.use(requireAdmin)

router.use('/dashboard', dashboardRoutes)
router.use('/books', adminBooksRoutes)
router.use('/authors', adminAuthorsRoutes)
router.use('/enquiries', adminEnquiriesRoutes)
router.use('/revenue', adminRevenueRoutes)
router.use('/payouts', adminPayoutsRoutes)
router.use('/orders', adminOrdersRoutes)
router.get('/invoices/:id/pdf', requirePermission('orders', 'export'), exportAdminInvoicePdf)
router.use('/reviews', adminReviewsRoutes)
router.use('/users', adminUsersRoutes)
router.use('/roles', rolesRoutes)
router.use('/subadmins', subadminsRoutes)
router.use('/newsletter', adminNewsletterRoutes)
router.use('/settings', settingsRoutes)
router.use('/audit-logs', auditLogsRoutes)

export default router
