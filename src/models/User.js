import mongoose from "mongoose";

// Better Auth owns the "user" collection (added in the auth batch).
// This read-mostly model only lets Mongoose populate() manager/customer refs.
// Do not create users through this model: use Better Auth so passwords are hashed.
const userSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    image: String,
    role: String,
    status: String,
    phone: String,
    store: { type: mongoose.Schema.Types.ObjectId, ref: "Store" },
  },
  { collection: "user", strict: false, timestamps: false },
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
