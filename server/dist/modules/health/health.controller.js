import { isDBReady } from '../../config/db.js';
export function getHealth(_req, res) {
    res.status(200).json({
        success: true,
        service: 'bookweave-api',
        status: 'ok',
        timestamp: new Date().toISOString(),
    });
}
export function getReadiness(_req, res) {
    const ready = isDBReady();
    res.status(ready ? 200 : 503).json({
        success: ready,
        database: ready ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
    });
}
//# sourceMappingURL=health.controller.js.map