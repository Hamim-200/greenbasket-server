// Demo products. Images are public demo photos; replace them with your own
// Cloudinary uploads from the manager dashboard later.
// discountPrice: null means no offer. A few items have low or zero stock on purpose.
const img = (name) => `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name)}.png`;

export const products = [
  // Fresh Farm Dhanmondi
  { store: "fresh-farm-dhanmondi", category: "fruits", name: "Sagar Banana", unit: "dozen", price: 140, discountPrice: 120, stock: 60, isFeatured: true, image: img("Banana"), description: "Sweet, ripe Sagar bananas from local farms. Great for breakfast and smoothies." },
  { store: "fresh-farm-dhanmondi", category: "fruits", name: "Himsagar Mango", unit: "kg", price: 180, discountPrice: null, stock: 40, isFeatured: true, image: img("Mango"), description: "Juicy Himsagar mangoes from Rajshahi, hand picked at peak ripeness." },
  { store: "fresh-farm-dhanmondi", category: "fruits", name: "Green Apple", unit: "kg", price: 320, discountPrice: 285, stock: 8, isFeatured: false, image: img("Apple"), description: "Crisp and tangy imported green apples." },
  { store: "fresh-farm-dhanmondi", category: "fruits", name: "Lemon", unit: "dozen", price: 60, discountPrice: null, stock: 100, isFeatured: false, image: img("Lemon"), description: "Fresh juicy lemons, ideal for sherbet and cooking." },
  { store: "fresh-farm-dhanmondi", category: "vegetables", name: "Deshi Potato", unit: "kg", price: 55, discountPrice: 48, stock: 200, isFeatured: false, image: img("Potatoes"), description: "Everyday deshi potatoes for bhorta, curry and fries." },
  { store: "fresh-farm-dhanmondi", category: "vegetables", name: "Red Tomato", unit: "kg", price: 90, discountPrice: null, stock: 75, isFeatured: true, image: img("Tomato"), description: "Firm red tomatoes for salads and curries." },
  { store: "fresh-farm-dhanmondi", category: "vegetables", name: "Carrot", unit: "kg", price: 80, discountPrice: 65, stock: 50, isFeatured: false, image: img("Carrots"), description: "Sweet, crunchy carrots, washed and ready to cook." },
  { store: "fresh-farm-dhanmondi", category: "vegetables", name: "Fresh Spinach", unit: "bundle", price: 30, discountPrice: null, stock: 0, isFeatured: false, image: img("Spinach"), description: "Tender palong shak bundles, picked this morning." },
  { store: "fresh-farm-dhanmondi", category: "dairy-eggs", name: "Farm Fresh Eggs", unit: "dozen", price: 165, discountPrice: 150, stock: 90, isFeatured: true, image: img("Eggs"), description: "Brown farm eggs, collected daily." },
  { store: "fresh-farm-dhanmondi", category: "dairy-eggs", name: "Pasteurised Milk", unit: "litre", price: 100, discountPrice: null, stock: 70, isFeatured: false, image: img("Milk"), description: "Fresh pasteurised cow milk, 1 litre pack." },
  { store: "fresh-farm-dhanmondi", category: "dairy-eggs", name: "Sweet Yogurt (Mishti Doi)", unit: "500 g", price: 140, discountPrice: 125, stock: 6, isFeatured: false, image: img("Greek Yogurt"), description: "Traditional Bogura style mishti doi in a clay pot." },

  // Green Valley Mart Gulshan
  { store: "green-valley-mart-gulshan", category: "meat-fish", name: "Broiler Chicken", unit: "kg", price: 220, discountPrice: 199, stock: 45, isFeatured: true, image: img("Chicken"), description: "Fresh, cleaned broiler chicken, cut to order." },
  { store: "green-valley-mart-gulshan", category: "meat-fish", name: "Beef (Bone-in)", unit: "kg", price: 780, discountPrice: null, stock: 25, isFeatured: false, image: img("Beef"), description: "Fresh deshi beef, bone-in curry cut." },
  { store: "green-valley-mart-gulshan", category: "meat-fish", name: "Atlantic Salmon Fillet", unit: "500 g", price: 1450, discountPrice: 1290, stock: 9, isFeatured: true, image: img("Salmon"), description: "Imported salmon fillet, skin-on, frozen fresh." },
  { store: "green-valley-mart-gulshan", category: "meat-fish", name: "Tiger Prawns", unit: "500 g", price: 650, discountPrice: null, stock: 15, isFeatured: false, image: img("King Prawns"), description: "Large Khulna tiger prawns, cleaned and deveined." },
  { store: "green-valley-mart-gulshan", category: "dairy-eggs", name: "Cheddar Cheese", unit: "250 g", price: 520, discountPrice: 470, stock: 20, isFeatured: false, image: img("Cheddar Cheese"), description: "Mature cheddar cheese block, imported." },
  { store: "green-valley-mart-gulshan", category: "dairy-eggs", name: "Salted Butter", unit: "250 g", price: 380, discountPrice: null, stock: 30, isFeatured: false, image: img("Butter"), description: "Creamy salted butter for baking and toast." },
  { store: "green-valley-mart-gulshan", category: "bakery", name: "Whole Wheat Bread", unit: "piece", price: 110, discountPrice: 95, stock: 35, isFeatured: true, image: img("Bread"), description: "Soft whole wheat sandwich loaf, baked daily." },
  { store: "green-valley-mart-gulshan", category: "bakery", name: "Butter Croissant", unit: "piece", price: 90, discountPrice: null, stock: 4, isFeatured: false, image: img("Puff Pastry"), description: "Flaky butter croissant from our in-house bakery." },
  { store: "green-valley-mart-gulshan", category: "fruits", name: "Strawberries", unit: "250 g", price: 350, discountPrice: 299, stock: 18, isFeatured: false, image: img("Strawberries"), description: "Sweet red strawberries, locally grown." },
  { store: "green-valley-mart-gulshan", category: "beverages", name: "Fresh Orange Juice", unit: "litre", price: 290, discountPrice: null, stock: 22, isFeatured: false, image: img("Orange"), description: "Cold pressed orange juice with no added sugar." },
  { store: "green-valley-mart-gulshan", category: "vegetables", name: "Broccoli", unit: "piece", price: 120, discountPrice: 99, stock: 28, isFeatured: false, image: img("Broccoli"), description: "Fresh green broccoli heads." },

  // Daily Basket Mirpur
  { store: "daily-basket-mirpur", category: "pantry-staples", name: "Miniket Rice", unit: "kg", price: 82, discountPrice: 76, stock: 300, isFeatured: true, image: img("Rice"), description: "Premium miniket rice, clean and polished." },
  { store: "daily-basket-mirpur", category: "pantry-staples", name: "Masoor Dal", unit: "kg", price: 140, discountPrice: null, stock: 120, isFeatured: false, image: img("Red Lentils"), description: "Fine red lentils (moshur dal)." },
  { store: "daily-basket-mirpur", category: "pantry-staples", name: "Soybean Oil", unit: "litre", price: 185, discountPrice: 175, stock: 80, isFeatured: false, image: img("Vegetable Oil"), description: "Fortified soybean oil, 1 litre bottle." },
  { store: "daily-basket-mirpur", category: "pantry-staples", name: "White Sugar", unit: "kg", price: 135, discountPrice: null, stock: 150, isFeatured: false, image: img("Sugar"), description: "Refined white sugar." },
  { store: "daily-basket-mirpur", category: "pantry-staples", name: "Atta (Whole Wheat Flour)", unit: "kg", price: 65, discountPrice: null, stock: 10, isFeatured: false, image: img("Flour"), description: "Fresh whole wheat atta for roti and paratha." },
  { store: "daily-basket-mirpur", category: "pantry-staples", name: "Sundarban Honey", unit: "500 g", price: 650, discountPrice: 560, stock: 14, isFeatured: true, image: img("Honey"), description: "Pure natural honey collected from the Sundarbans." },
  { store: "daily-basket-mirpur", category: "beverages", name: "Premium Black Tea", unit: "500 g", price: 320, discountPrice: 290, stock: 60, isFeatured: false, image: img("Tea"), description: "Strong Sylhet black tea leaves." },
  { store: "daily-basket-mirpur", category: "beverages", name: "Instant Coffee", unit: "pack", price: 450, discountPrice: null, stock: 25, isFeatured: false, image: img("Coffee"), description: "Rich instant coffee, 100 g jar." },
  { store: "daily-basket-mirpur", category: "snacks", name: "Roasted Peanuts", unit: "250 g", price: 120, discountPrice: 99, stock: 70, isFeatured: false, image: img("Peanuts"), description: "Crunchy salted roasted peanuts." },
  { store: "daily-basket-mirpur", category: "snacks", name: "Dark Chocolate Bar", unit: "piece", price: 250, discountPrice: null, stock: 3, isFeatured: false, image: img("Dark Chocolate"), description: "70% cocoa dark chocolate bar." },
  { store: "daily-basket-mirpur", category: "snacks", name: "Cashew Nuts", unit: "250 g", price: 480, discountPrice: 420, stock: 0, isFeatured: false, image: img("Cashew Nuts"), description: "Whole roasted cashew nuts." },
  { store: "daily-basket-mirpur", category: "vegetables", name: "Red Onion", unit: "kg", price: 95, discountPrice: null, stock: 180, isFeatured: false, image: img("Red Onions"), description: "Deshi red onions, a kitchen essential." },
  { store: "daily-basket-mirpur", category: "vegetables", name: "Garlic", unit: "500 g", price: 120, discountPrice: 110, stock: 65, isFeatured: false, image: img("Garlic"), description: "Strong flavoured deshi garlic." },
  { store: "daily-basket-mirpur", category: "bakery", name: "Toast Biscuits", unit: "pack", price: 80, discountPrice: null, stock: 55, isFeatured: false, image: img("Digestive Biscuits"), description: "Crispy tea-time toast biscuits." },
];
