import mongoose from 'mongoose';
import { getEnv } from './env.js';
export async function connectDB() {
    const { MONGODB_URI } = getEnv();
    mongoose.set('strictQuery', true);
    await mongoose.connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
    });
    console.log('[DB] MongoDB connected successfully');
}
export async function disconnectDB() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
        console.log('[DB] MongoDB disconnected');
    }
}
export function isDBReady() {
    return mongoose.connection.readyState === 1;
}
//# sourceMappingURL=db.js.map