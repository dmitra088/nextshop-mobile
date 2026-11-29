import { money, pluralize } from "@/lib/format";

export const oneDecimal = (value: number) => String(Math.round(value * 10) / 10);

export const priceLabel = (price: number, compareAt?: number) =>
  compareAt !== undefined && compareAt > price ? `Now ${money(price)}, was ${money(compareAt)}` : money(price);

export const ratingLabel = (rating: number, reviews: number) =>
  `Rated ${oneDecimal(rating)} out of 5, ${pluralize(reviews, "review")}`;

export const countLabel = (label: string, count: number | undefined) =>
  count && count > 0 ? `${label}, ${pluralize(count, "item")}` : label;

export const heartLabel = (saved: boolean, name: string) => (saved ? `Remove ${name} from Saved` : `Save ${name}`);
