export type SeedNode = { slug: string; name: string };

export type SeedCategory = SeedNode & { subcategories: SeedNode[] };

export type SeedDepartment = SeedNode & { featured: boolean; categories: SeedCategory[] };

const node = (slug: string, name: string): SeedNode => ({ slug, name });

const category = (slug: string, name: string, subcategories: SeedNode[] = []): SeedCategory => ({
  slug,
  name,
  subcategories,
});

const department = (slug: string, name: string, featured: boolean, categories: SeedCategory[]): SeedDepartment => ({
  slug,
  name,
  featured,
  categories,
});

export const MOCK_TAXONOMY: readonly SeedDepartment[] = [
  department("electronics", "Electronics", true, [
    category("audio", "Audio", [
      node("headphones", "Headphones"),
      node("speakers", "Speakers"),
      node("turntables", "Turntables"),
      node("amplifiers", "Amplifiers"),
    ]),
    category("computers", "Computers", [
      node("laptops", "Laptops"),
      node("monitors", "Monitors"),
      node("accessories", "Accessories"),
    ]),
    category("phones", "Phones", [
      node("smartphones", "Smartphones"),
      node("cases", "Cases"),
      node("chargers", "Chargers"),
    ]),
    category("cameras", "Cameras"),
    category("wearables", "Wearables"),
    category("gaming", "Gaming"),
  ]),
  department("home", "Home", true, [
    category("kitchen", "Kitchen"),
    category("furniture", "Furniture"),
    category("bedding", "Bedding"),
    category("lighting", "Lighting"),
    category("storage", "Storage"),
  ]),
  department("apparel", "Apparel", true, [
    category("women", "Women"),
    category("men", "Men"),
    category("kids", "Kids"),
    category("shoes", "Shoes"),
    category("accessories", "Accessories"),
  ]),
  department("beauty", "Beauty", true, [
    category("skincare", "Skincare"),
    category("makeup", "Makeup"),
    category("haircare", "Haircare"),
    category("fragrance", "Fragrance"),
  ]),
  department("sports", "Sports", true, [
    category("fitness", "Fitness"),
    category("running", "Running"),
    category("cycling", "Cycling"),
    category("outdoor", "Outdoor"),
  ]),
  department("grocery", "Grocery", true, [
    category("pantry", "Pantry"),
    category("snacks", "Snacks"),
    category("beverages", "Beverages"),
    category("breakfast", "Breakfast"),
  ]),
  department("toys", "Toys", false, [
    category("building-sets", "Building sets"),
    category("puzzles", "Puzzles"),
    category("outdoor-play", "Outdoor play"),
    category("plush", "Plush"),
  ]),
  department("books", "Books", false, [
    category("fiction", "Fiction"),
    category("non-fiction", "Non-fiction"),
    category("childrens", "Children's"),
    category("cookbooks", "Cookbooks"),
  ]),
  department("garden", "Garden", false, [
    category("tools", "Tools"),
    category("plants", "Plants & seeds"),
    category("outdoor-furniture", "Outdoor furniture"),
    category("watering", "Watering"),
  ]),
  department("pets", "Pets", false, [
    category("dogs", "Dogs"),
    category("cats", "Cats"),
    category("aquatics", "Aquatics"),
  ]),
  department("health", "Health", false, [
    category("vitamins", "Vitamins"),
    category("personal-care", "Personal care"),
    category("first-aid", "First aid"),
  ]),
  department("office", "Office", false, [
    category("stationery", "Stationery"),
    category("desk", "Desk accessories"),
    category("printers", "Printers & ink"),
  ]),
];
