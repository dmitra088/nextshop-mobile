export type Colour = { name: string; hex: string };

export type ProductStatus = "active" | "archived";

export type Product = {
  id: string;
  name: string;
  brand: string;
  price: number;
  compareAt?: number;
  rating: number;
  reviews: number;
  path: string[];
  colours: Colour[];
  imageUrl?: string;
  status: ProductStatus;
  stock: number;
};

export type TaxonomyNode = { slug: string; name: string; count: number };

export type Subcategory = TaxonomyNode;

export type Category = TaxonomyNode & { subcategories: Subcategory[] };

export type Department = TaxonomyNode & { featured: boolean; categories: Category[] };

export type SortKey = "relevance" | "price-asc" | "price-desc" | "rating" | "newest";

export type ProductSort = SortKey | "reviews";

export type ProductQuery = {
  q?: string;
  path?: string[];
  types?: string[];
  min?: number;
  max?: number;
  rating?: number;
  deals?: boolean;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
};

export type ProductPage = {
  items: Product[];
  total: number;
  page: number;
  pageCount: number;
  typeCounts: Record<string, number>;
};

export type DepartmentMatch = { slug: string; name: string; count: number };

export type CartLine = { productId: string; colour?: string; qty: number };

export type SavedItem = { productId: string; savedAt: string };

export type Address = { name: string; line1: string; city: string; postcode: string; phone: string };

export type PaymentMethod = "card" | "upi" | "netbanking";

export type Payment = { method: PaymentMethod; last4?: string };

export type CheckoutDraft = { address?: Address; payment?: Payment };

export type OrderStatus = "processing" | "in-transit" | "delivered";

export type OrderItem = { productId: string; name: string; colour?: string; qty: number; price: number };

export type Order = {
  id: string;
  email: string;
  placedAt: string;
  status: OrderStatus;
  deliveryDate: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  payment: string;
  shipTo: Address;
};

export type User = { id: string; name: string; email: string };

export type AuthProvider = "credential" | "google" | "apple";

export type Session = { user: User; token: string };

export type Appearance = "system" | "light" | "dark";
