import crypto from 'node:crypto';
export function generateOtp() {
    return crypto.randomInt(100000, 1000000).toString();
}
export function hashOtp(otp) {
    return crypto.createHash('sha256').update(otp).digest('hex');
}
export function verifyOtpHash(submittedOtp, storedHash) {
    const submitted = Buffer.from(hashOtp(submittedOtp), 'hex');
    const stored = Buffer.from(storedHash, 'hex');
    if (submitted.length !== stored.length)
        return false;
    return crypto.timingSafeEqual(submitted, stored);
}
export function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
export function isSafeHttpUrl(raw) {
    try {
        const url = new URL(raw);
        return url.protocol === 'https:' || url.protocol === 'http:';
    }
    catch {
        return false;
    }
}
export function escapeCsvCell(value) {
    const text = Array.isArray(value) ? value.join(', ') : String(value ?? '');
    // Mitigate spreadsheet formula injection (CSV Injection)
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
}
export function escapeXml(value) {
    return value.replace(/[<>&'"]/g, (ch) => {
        const map = {
            '<': '&lt;',
            '>': '&gt;',
            '&': '&amp;',
            "'": '&apos;',
            '"': '&quot;',
        };
        return map[ch] ?? ch;
    });
}
export function escapeHtmlAttr(value) {
    return escapeXml(String(value ?? ''));
}
//# sourceMappingURL=security.js.map