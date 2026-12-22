import { Store } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";

// Finds the store of the logged-in manager and puts it on req.store.
// Every manager query uses this id, never a store id sent by the browser.
export async function loadManagerStore(req, _res, next) {
  const store = await Store.findOne({ manager: req.user._id }).lean();
  if (!store) throw ApiError.notFound("No store is linked to your account. Please contact support.");
  req.store = store;
  next();
}
