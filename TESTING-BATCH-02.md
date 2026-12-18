# Batch 2 test list (Thunder Client or browser)

Base URL: http://localhost:5000

| Request | What you should see |
|---|---|
| GET /api/health | `database: "connected"` |
| GET /api/categories | 8 categories, each with `productCount` |
| GET /api/stores | 3 stores |
| GET /api/stores/daily-basket-mirpur | one store with `productCount` |
| GET /api/products | 12 products, `meta.total` 36, `totalPages` 3 |
| GET /api/products?page=2 | the next 12 |
| GET /api/products?q=rice | Miniket Rice |
| GET /api/products?category=fruits | 5 fruits |
| GET /api/products?store=fresh-farm-dhanmondi&sort=price-asc | cheapest first |
| GET /api/products?minPrice=100&maxPrice=200 | prices between 100 and 200 |
| GET /api/products?onSale=true&sort=discount | biggest discount first |
| GET /api/products?inStock=true | 34 products (2 are out of stock) |
| GET /api/products/featured | 8 products |
| GET /api/products/offers | up to 8 discounted, in-stock products |
| GET /api/products/<copy an _id> | `product` plus `related` |
| GET /api/products/123 | 400 "Invalid id" |
| GET /api/products?limit=100 | 400 "Too big" |
| GET /api/products?category=nope | 404 "Category not found" |
| GET /api/nothing | 404 "Route not found" |
