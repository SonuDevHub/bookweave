import { Router } from 'express';
import { requireUser } from '../../middleware/auth.js';
import { orderLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { cancelMyOrder, createOrder, downloadMyInvoicePdf, handlePaymentWebhook, listMyOrders, } from './orders.controller.js';
import { createOrderSchema } from './orders.validator.js';
const router = Router();
router.post('/orders', requireUser, orderLimiter, validate(createOrderSchema), createOrder);
router.get('/orders', requireUser, listMyOrders);
router.post('/orders/:id/cancel', requireUser, cancelMyOrder);
router.get('/invoices/:id/pdf', requireUser, downloadMyInvoicePdf);
router.post('/webhooks/:provider', handlePaymentWebhook);
export default router;
//# sourceMappingURL=orders.routes.js.map