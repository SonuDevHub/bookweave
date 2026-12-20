import mongoose, { Schema } from 'mongoose';
const counterSchema = new Schema({
    key: { type: String, required: true, unique: true },
    seq: { type: Number, default: 0 },
});
export const Counter = mongoose.model('Counter', counterSchema);
export async function getNextSequence(prefix, name) {
    const year = new Date().getFullYear();
    const key = `${name}:${year}`;
    const updated = await Counter.findOneAndUpdate({ key }, { $inc: { seq: 1 } }, { new: true, upsert: true });
    const padded = String(updated.seq).padStart(5, '0');
    return `${prefix}-${year}-${padded}`;
}
export default Counter;
//# sourceMappingURL=Counter.js.map