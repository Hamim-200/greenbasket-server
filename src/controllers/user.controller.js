import { ROLES } from "../constants/index.js";
import { Store, User } from "../models/index.js";
import { sendSuccess } from "../utils/response.js";

async function profileOf(user) {
  const profile = {
    id: String(user._id),
    name: user.name,
    email: user.email,
    image: user.image || "",
    phone: user.phone || "",
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    store: null,
  };
  if (user.role === ROLES.MANAGER) {
    profile.store = await Store.findOne({ manager: user._id }).select("name slug address isActive").lean();
  }
  return profile;
}

// GET /api/users/me -> the logged-in user's profile (and store for managers)
export async function getMe(req, res) {
  sendSuccess(res, { data: await profileOf(req.user), message: "Profile loaded" });
}

// PATCH /api/users/me { name?, image?, phone? }
export async function updateMe(req, res) {
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { ...req.valid.body, updatedAt: new Date() } },
    { returnDocument: "after" },
  )
    .select("name email image role status phone createdAt")
    .lean();
  sendSuccess(res, { data: await profileOf(updated), message: "Profile updated" });
}
