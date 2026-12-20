import { getEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { ensureCriticalIndexes } from './config/indexes.js';
import { createApp } from './app.js';
let server = null;
async function bootstrap() {
    const env = getEnv(); // Fails fast if required env vars are missing/invalid
    await connectDB();
    await ensureCriticalIndexes();
    const app = createApp();
    server = app.listen(env.PORT, () => {
        console.log(`[BookWeave] Running on port ${env.PORT} (${env.NODE_ENV}) | site: ${env.normalizedSiteUrl}`);
        console.log(`  Website:   /`);
        console.log(`  Web API:   /api`);
        console.log(`  Admin UI:  /admin`);
        console.log(`  Admin API: /admin/api`);
    });
}
async function shutdown(signal) {
    console.log(`[BookWeave] ${signal} received, shutting down gracefully...`);
    try {
        if (server) {
            await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
        }
        await disconnectDB();
        process.exit(0);
    }
    catch (err) {
        console.error('[BookWeave] Shutdown error:', err.message);
        process.exit(1);
    }
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
bootstrap().catch((err) => {
    console.error('[BookWeave] Startup failed:', err.message);
    process.exit(1);
});
//# sourceMappingURL=server.js.map