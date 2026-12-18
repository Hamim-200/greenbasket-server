// Escape user text before putting it in a RegExp (prevents ReDoS / regex injection).
export const escapeRegex = (text = "") => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
