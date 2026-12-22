import { randomBytes } from "node:crypto";

const code = (length) => randomBytes(length).toString("base64url").replace(/[-_]/g, "X").slice(0, length).toUpperCase();
const datePart = () => new Date().toISOString().slice(2, 10).replace(/-/g, ""); // YYMMDD

// GB-261222-7K2QX: readable order numbers for customers and managers
export const newOrderNumber = () => `GB-${datePart()}-${code(5)}`;
// One id shared by all store orders created in the same checkout
export const newCheckoutId = () => `CHK-${datePart()}-${code(8)}`;
export const newTranId = () => `TXN-${datePart()}-${code(10)}`;
