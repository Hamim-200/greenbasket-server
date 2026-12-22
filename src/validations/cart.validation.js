import { z } from "zod";
import { MAX_QTY_PER_ITEM } from "../services/cart.service.js";
import { objectId } from "./common.js";

const quantity = z.coerce.number().int("Quantity must be a whole number").min(1, "Quantity must be at least 1").max(MAX_QTY_PER_ITEM, `You can add at most ${MAX_QTY_PER_ITEM} of one item`);

export const addItemBody = z.object({ productId: objectId, quantity: quantity.default(1) }).strict();
export const updateItemBody = z.object({ quantity }).strict();
export const productIdParams = z.object({ productId: objectId });
