import type { LucideIcon } from "lucide-react-native";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import Truck from "lucide-react-native/icons/truck";
import { Fragment } from "react";
import { View } from "react-native";

import { priceLabel } from "@/components/accessibility-labels";
import { Icon } from "@/components/icon";
import { PriceText } from "@/components/price-text";
import { SaleBadge } from "@/components/sale-badge";
import { Swatch } from "@/components/swatch";
import { Text } from "@/components/text";
import { LinkedText, TextLink } from "@/components/text-link";
import { discountPercent, NO_LONGER_AVAILABLE } from "@/domain/product";
import type { TrailNode } from "@/domain/taxonomy";
import type { Colour, Product } from "@/domain/types";
import { addDays, fmtWeekday, localToday } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

const DELIVERY_DAYS_FROM_TODAY = 7;

export const deliveryEta = (now: Date = new Date()) =>
  fmtWeekday(addDays(localToday(now), DELIVERY_DAYS_FROM_TODAY).toISOString());

const SMALL_TEXT = { fontSize: 13, lineHeight: 18 };

const CARD_TEXT = { fontSize: 13.5, lineHeight: 19 };

type BreadcrumbProps = { trail: readonly TrailNode[]; onOpen: (slugs: string[]) => void };

export function Breadcrumb({ trail, onOpen }: BreadcrumbProps) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space[1.5] }}>
      {trail.map((node, index) => (
        <Fragment key={node.slugs.join("/")}>
          {index > 0 ? (
            <Text
              color="muted"
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={{ fontSize: 12.5, lineHeight: 18 }}
            >
              /
            </Text>
          ) : null}
          <TextLink label={node.label} color="muted" size={12.5} weight="regular" onPress={() => onOpen(node.slugs)} />
        </Fragment>
      ))}
    </View>
  );
}

export function PriceRow({ product }: { product: Pick<Product, "price" | "compareAt"> }) {
  const percent = discountPercent(product);
  const label = percent > 0 ? `${priceLabel(product.price, product.compareAt)}, save ${percent}%` : undefined;
  return (
    <View accessible accessibilityLabel={label ?? priceLabel(product.price, product.compareAt)}>
      <PriceText
        size="product"
        price={product.price}
        compareAt={product.compareAt}
        accessible={false}
        trailing={percent > 0 ? <SaleBadge variant="save" percent={percent} accessible={false} /> : null}
      />
    </View>
  );
}

type ColourPickerProps = { colours: readonly Colour[]; selected?: string; onSelect: (name: string) => void };

export function ColourPicker({ colours, selected, onSelect }: ColourPickerProps) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space[1.5], paddingTop: theme.space[3.5], paddingHorizontal: theme.size.screenX }}>
      <Text color="muted" style={SMALL_TEXT}>
        {"Colour — "}
        <Text font="medium" style={SMALL_TEXT}>
          {selected}
        </Text>
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.space[1], marginLeft: -7 }}>
        {colours.map((colour) => (
          <Swatch
            key={colour.name}
            name={colour.name}
            hex={colour.hex}
            selected={colour.name === selected}
            onPress={() => onSelect(colour.name)}
          />
        ))}
      </View>
    </View>
  );
}

function CardLine({ icon, strong, rest }: { icon: LucideIcon; strong: string; rest: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: theme.space[2.5] }}>
      <Icon icon={icon} size={18} />
      <Text color="muted" style={[CARD_TEXT, { flex: 1 }]}>
        <Text font="semibold" style={CARD_TEXT}>
          {strong}
        </Text>
        {` ${rest}`}
      </Text>
    </View>
  );
}

export function DeliveryCard({ eta }: { eta: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        marginTop: theme.space[3.5],
        marginHorizontal: theme.size.screenX,
        gap: theme.space[2],
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.space[3.5],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
      }}
    >
      <CardLine icon={Truck} strong="Free delivery" rest={eta} />
      <CardLine icon={RotateCcw} strong="Free returns" rest="within 30 days" />
    </View>
  );
}

export function SoldBy({ brand }: { brand: string }) {
  const theme = useTheme();
  return (
    <Text color="muted" style={[CARD_TEXT, { marginTop: theme.space[3.5], paddingHorizontal: theme.size.screenX }]}>
      <Text font="semibold" style={CARD_TEXT}>
        Sold by
      </Text>
      {` ${brand} · 98% positive`}
    </Text>
  );
}

type UnavailableNoticeProps = { shelf?: TrailNode; onOpenShelf: (slugs: string[]) => void };

export function UnavailableNotice({ shelf, onOpenShelf }: UnavailableNoticeProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        marginTop: theme.space[3.5],
        marginHorizontal: theme.size.screenX,
        gap: theme.space[1.5],
        padding: theme.space[4],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
      }}
    >
      <Text font="semibold" accessibilityRole="header" style={{ fontSize: 15, lineHeight: 20 }}>
        {NO_LONGER_AVAILABLE}
      </Text>
      <LinkedText
        variant="callout"
        color="muted"
        parts={[
          "This product can't be ordered any more.",
          ...(shelf
            ? [" Find something similar in ", { link: shelf.label, onPress: () => onOpenShelf(shelf.slugs) }, "."]
            : []),
        ]}
      />
    </View>
  );
}
