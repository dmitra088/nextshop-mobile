import { View } from "react-native";

import { oneDecimal } from "@/components/accessibility-labels";
import { Text } from "@/components/text";
import { LinkedText } from "@/components/text-link";
import { itemNumber } from "@/domain/product";
import type { Product } from "@/domain/types";
import { fmtCount, pluralize, stars } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

export const PRODUCT_SECTIONS = ["overview", "specifications", "reviews", "shipping"] as const;

export type ProductSection = (typeof PRODUCT_SECTIONS)[number];

export const parseSection = (raw: unknown): ProductSection | undefined =>
  PRODUCT_SECTIONS.find((section) => section === raw);

export const sectionTitle = (section: ProductSection, product: Pick<Product, "reviews">) => {
  if (section === "overview") return "Overview";
  if (section === "specifications") return "Specifications";
  if (section === "reviews") return `Reviews · ${fmtCount(product.reviews)}`;
  return "Shipping & returns";
};

const PANEL_TEXT = { fontSize: 14.5, lineHeight: 22 };

function overviewText(product: Pick<Product, "name" | "brand" | "rating" | "reviews">, labels: string[]) {
  const rating = oneDecimal(product.rating);
  const shoppers = fmtCount(product.reviews);
  const praise =
    labels.length > 0
      ? `Part of our ${labels.join(" › ")} range, rated ${rating} out of 5 by ${shoppers} shoppers.`
      : `Rated ${rating} out of 5 by ${shoppers} shoppers.`;
  return `${product.name} from ${product.brand}. ${praise} Every order ships free and can be returned within 30 days.`;
}

export function OverviewPanel({ product, labels }: { product: Product; labels: string[] }) {
  return (
    <Text color="muted" style={PANEL_TEXT}>
      {overviewText(product, labels)}
    </Text>
  );
}

type SpecRow = { label: string; value: string; mono?: boolean };

function specificationRows(product: Product, labels: string[]): SpecRow[] {
  return [
    { label: "Brand", value: product.brand },
    { label: "Category", value: (labels.length > 0 ? labels : product.path).join(" / ") },
    ...(product.colours.length > 0
      ? [{ label: "Colours", value: product.colours.map((colour) => colour.name).join(", ") }]
      : []),
    { label: "Item number", value: itemNumber(product.id), mono: true },
  ];
}

export function SpecificationsPanel({ product, labels }: { product: Product; labels: string[] }) {
  const theme = useTheme();
  const rows = specificationRows(product, labels);

  return (
    <View style={{ gap: theme.space[3] }}>
      {rows.map((row) => (
        <View key={row.label} style={{ flexDirection: "row", gap: theme.space[4] }}>
          <Text variant="callout" color="subtle" style={{ width: 112 }}>
            {row.label}
          </Text>
          <Text variant="callout" font={row.mono ? "mono" : undefined} style={{ flex: 1 }}>
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const reviewsSummary = (reviews: number) => `Based on ${pluralize(reviews, "review")} from verified buyers.`;

export function ReviewsPanel({ product }: { product: Product }) {
  const theme = useTheme();
  const score = product.rating.toFixed(1);
  const summary = reviewsSummary(product.reviews);

  return (
    <View
      accessible
      accessibilityLabel={`Rated ${score} out of 5. ${summary}`}
      style={{ flexDirection: "row", alignItems: "center", gap: theme.space[5] }}
    >
      <Text font="semibold" style={{ fontSize: 40, lineHeight: 46, letterSpacing: -0.8 }}>
        {score}
      </Text>
      <View style={{ flex: 1, gap: theme.space[1] }}>
        <Text style={{ fontSize: 16, lineHeight: 20 }}>{stars(product.rating)}</Text>
        <Text variant="callout" color="muted">
          {summary}
        </Text>
      </View>
    </View>
  );
}

export function ShippingPanel({ onOpenOrders }: { onOpenOrders: () => void }) {
  return (
    <LinkedText
      color="muted"
      size={PANEL_TEXT}
      parts={[
        "Free standard delivery on every order, usually within 5–7 days. Changed your mind? Returns are free within 30 days — start one from ",
        { link: "Your orders", onPress: onOpenOrders },
        ".",
      ]}
    />
  );
}
