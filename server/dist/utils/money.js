import { CURRENCY_META, DEFAULT_EXCHANGE_RATES } from '../constants/index.js';
export function convertMinorFromINR(amountMinorINR, targetCurrency, rates = DEFAULT_EXCHANGE_RATES) {
    if (targetCurrency === 'INR' || amountMinorINR <= 0) {
        return Math.max(0, Math.round(amountMinorINR));
    }
    const rate = rates[targetCurrency] ?? DEFAULT_EXCHANGE_RATES[targetCurrency];
    return Math.max(0, Math.round(amountMinorINR * rate));
}
export function formatMoney(amountMinor, currency) {
    const amount = amountMinor / 100;
    try {
        return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
            style: 'currency',
            currency,
            minimumFractionDigits: CURRENCY_META[currency].decimals,
            maximumFractionDigits: CURRENCY_META[currency].decimals,
        }).format(amount);
    }
    catch {
        return `${CURRENCY_META[currency]?.symbol ?? ''}${amount.toFixed(2)}`;
    }
}
export function calculateRoyaltyMinor(grossMinor, royaltyRatePercent) {
    const clampedRate = Math.min(100, Math.max(0, royaltyRatePercent));
    return Math.round((Math.max(0, grossMinor) * clampedRate) / 100);
}
//# sourceMappingURL=money.js.map