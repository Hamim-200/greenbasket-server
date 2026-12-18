// Seeds categories, demo stores and demo products.
//   npm run seed        -> add/update demo data (safe to run many times)
//   npm run seed:fresh  -> delete demo products/stores/categories first, then seed
// Users (admin and demo managers) are seeded by Better Auth in the auth batch.
import { connectDB, disconnectDB } from "../src/config/db.js";
import { Category, Product, Store } from "../src/models/index.js";
import { categories } from "../src/seed/categories.js";
import { products } from "../src/seed/products.js";
import { stores } from "../src/seed/stores.js";

const fresh = process.argv.includes("--fresh");

async function run() {
  const conn = await connectDB();
  console.log(`Connected to ${conn.connection.name}`);

  if (fresh) {
    const demoStoreSlugs = stores.map((s) => s.slug);
    const demoStores = await Store.find({ slug: { $in: demoStoreSlugs } }).select("_id");
    const removed = await Product.deleteMany({ store: { $in: demoStores.map((s) => s._id) } });
    await Store.deleteMany({ slug: { $in: demoStoreSlugs } });
    await Category.deleteMany({ slug: { $in: categories.map((c) => c.slug) } });
    console.log(`Fresh mode: removed ${removed.deletedCount} demo products, demo stores and categories`);
  }

  // Upsert by slug so running the seed twice never duplicates anything.
  const categoryIds = {};
  for (const data of categories) {
    const doc = await Category.findOneAndUpdate({ slug: data.slug }, data, { upsert: true, returnDocument: "after", runValidators: true });
    categoryIds[data.slug] = doc._id;
  }
  console.log(`Categories: ${categories.length}`);

  const storeIds = {};
  for (const data of stores) {
    // Keep an existing manager link if the store was already claimed.
    const doc = await Store.findOneAndUpdate({ slug: data.slug }, { $set: data }, { upsert: true, returnDocument: "after", runValidators: true });
    storeIds[data.slug] = doc._id;
  }
  console.log(`Stores: ${stores.length}`);

  let created = 0;
  let updated = 0;
  for (const { store, category, ...data } of products) {
    const storeId = storeIds[store];
    const categoryId = categoryIds[category];
    if (!storeId || !categoryId) throw new Error(`Bad seed reference in "${data.name}"`);

    let doc = await Product.findOne({ store: storeId, name: data.name });
    if (doc) updated += 1;
    else {
      doc = new Product({ store: storeId });
      created += 1;
    }
    doc.set({ ...data, category: categoryId, isActive: true });
    await doc.save(); // save() runs the hook that computes finalPrice / discountPercent
  }
  console.log(`Products: ${created} created, ${updated} updated`);

  await Promise.all([Category.syncIndexes(), Store.syncIndexes(), Product.syncIndexes()]);
  console.log("Indexes synced. Seed finished.");
}

try {
  await run();
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
