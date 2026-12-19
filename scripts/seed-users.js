// Creates the admin and demo accounts through Better Auth (so passwords are hashed
// properly), then sets their role and status. Safe to run many times.
//   npm run seed:users
// Needs in .env: ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_PASSWORD
// Run `npm run seed` first so the demo stores exist.
import { ObjectId } from "mongodb";
import { connectDB, disconnectDB } from "../src/config/db.js";
import { ROLES, USER_STATUS } from "../src/constants/index.js";
import { auth } from "../src/lib/auth.js";
import { PASSWORD_MESSAGE, PASSWORD_RULE } from "../src/lib/password.js";
import { Store, User } from "../src/models/index.js";

const { ADMIN_NAME = "GreenBasket Admin", ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_PASSWORD } = process.env;

function requirePassword(name, value) {
  if (!value) throw new Error(`${name} is missing in .env`);
  if (!PASSWORD_RULE.test(value)) throw new Error(`${name}: ${PASSWORD_MESSAGE}`);
}

const demoUsers = [
  { name: "Rahim Uddin", email: "manager.dhanmondi@greenbasket.demo", role: ROLES.MANAGER, store: "fresh-farm-dhanmondi" },
  { name: "Nusrat Jahan", email: "manager.gulshan@greenbasket.demo", role: ROLES.MANAGER, store: "green-valley-mart-gulshan" },
  { name: "Karim Hossain", email: "manager.mirpur@greenbasket.demo", role: ROLES.MANAGER, store: "daily-basket-mirpur" },
  { name: "Ayesha Rahman", email: "customer@greenbasket.demo", role: ROLES.CUSTOMER },
];

async function upsertUser({ name, email, password, role }) {
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Signs up as a customer first; the role is raised below. (The public sign-up
    // endpoint itself never accepts "admin".)
    await auth.api.signUpEmail({ body: { name, email, password } });
    user = await User.findOne({ email: email.toLowerCase() });
    console.log(`  created ${email}`);
  } else {
    console.log(`  exists  ${email}`);
  }
  await User.updateOne({ _id: user._id }, { $set: { role, status: USER_STATUS.ACTIVE } });
  return user;
}

async function run() {
  requirePassword("ADMIN_PASSWORD", ADMIN_PASSWORD);
  requirePassword("DEMO_PASSWORD", DEMO_PASSWORD);
  if (!ADMIN_EMAIL) throw new Error("ADMIN_EMAIL is missing in .env");

  await connectDB();

  console.log("Admin:");
  await upsertUser({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: ROLES.ADMIN });

  console.log("Demo users:");
  for (const demo of demoUsers) {
    const user = await upsertUser({ ...demo, password: DEMO_PASSWORD });
    if (demo.store) {
      const store = await Store.findOneAndUpdate(
        { slug: demo.store },
        { $set: { manager: new ObjectId(String(user._id)), isActive: true } },
        { returnDocument: "after" },
      );
      if (!store) console.warn(`  store "${demo.store}" not found. Run "npm run seed" first.`);
      else console.log(`  linked ${demo.email} -> ${store.name}`);
    }
  }

  // Sign-up created sessions for these accounts; they are not needed.
  const ids = (await User.find({ email: { $in: [ADMIN_EMAIL, ...demoUsers.map((d) => d.email)].map((e) => e.toLowerCase()) } }).select("_id")).map((u) => u._id);
  await User.db.collection("session").deleteMany({ userId: { $in: ids } });
  console.log("Done.");
}

try {
  await run();
} catch (error) {
  console.error("Seed users failed:", error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
  const { MongoClient } = await import("mongodb");
  if (globalThis.__greenbasketAuthMongo instanceof MongoClient) await globalThis.__greenbasketAuthMongo.close();
}
