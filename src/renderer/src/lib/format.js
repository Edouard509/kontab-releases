export function formatMoney(amount, currency) {
    const formatted = (amount ?? 0).toLocaleString('fr-FR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    return `${formatted} ${currency}`;
}
export function todayStr() {
    return new Date().toISOString().slice(0, 10);
}
export function addDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
}
