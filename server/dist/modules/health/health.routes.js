import { Router } from 'express';
import { isDBReady } from '../../config/db.js';
const router = Router();
router.get('/', (_req, res) => {
    res.status(200).json({
        success: true,
        service: 'bookweave-api',
        status: 'ok',
        timestamp: new Date().toISOString(),
    });
});
router.get('/ready', (_req, res) => {
    const ready = isDBReady();
    res.status(ready ? 200 : 503).json({
        success: ready,
        database: ready ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
    });
});
export default router;
//# sourceMappingURL=health.routes.js.map