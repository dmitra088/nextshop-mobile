import { Pressable, View } from "react-native";

import { ImagePlaceholder } from "@/components/image-placeholder";
import { ProductImage } from "@/components/product-image";
import { QuantityStepper } from "@/components/quantity-stepper";
import { SmallButton } from "@/components/small-button";
import { Text } from "@/components/text";
import { TextLink } from "@/components/text-link";
import type { PricedLine } from "@/domain/cart";
import { UNAVAILABLE_PRODUCT, unavailableLabel } from "@/domain/product";
import { money, shortName } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

const THUMB = 80;
const NAME_LINE_HEIGHT = 19;

const lineMeta = (line: Pick<PricedLine, "colour" | "product">) =>
  [line.colour, `${money(line.product.price)} each`].filter(Boolean).join(" · ");

function useRowStyle() {
  const theme = useTheme();
  return {
    flexDirection: "row",
    gap: theme.space[3.5],
    paddingVertical: theme.space[4],
    paddingHorizontal: theme.size.screenX,
    borderBottomWidth: 1,
    borderBottomColor: theme.c.line1,
  } as const;
}

type CartLineRowProps = {
  line: PricedLine;
  onOpen: () => void;
  onQtyChange: (qty: number) => void;
  onRemove: () => void;
  onSaveForLater: () => void;
};

export function CartLineRow({ line, onOpen, onQtyChange, onRemove, onSaveForLater }: CartLineRowProps) {
  const theme = useTheme();
  const rowStyle = useRowStyle();
  const { product } = line;
  const short = shortName(product.name);
  const nameSlop = Math.max(0, (theme.size.hitTarget - NAME_LINE_HEIGHT) / 2);

  return (
    <View style={rowStyle}>
      <Pressable
        onPress={onOpen}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <ProductImage imageUrl={product.imageUrl} size={THUMB} radius={theme.radius.button} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[1] }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: theme.space[2.5] }}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={product.name}
            onPress={onOpen}
            hitSlop={{ top: nameSlop, bottom: nameSlop }}
            style={({ pressed }) => [{ flex: 1, minWidth: 0 }, pressed && { opacity: 0.6 }]}
          >
            <Text variant="cardName" font="medium" numberOfLines={2}>
              {product.name}
            </Text>
          </Pressable>
          <Text font="semibold" accessibilityLabel={`Line total ${money(line.lineTotal)}`} style={{ lineHeight: 19 }}>
            {money(line.lineTotal)}
          </Text>
        </View>
        <Text variant="footnote" color="muted">
          {lineMeta(line)}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: theme.space[3], marginTop: theme.space[2] }}>
          <QuantityStepper qty={line.qty} name={short} onChange={onQtyChange} onRemove={onRemove} />
          <TextLink
            label="Save for later"
            size={13.5}
            underline={false}
            accessibilityRole="button"
            accessibilityLabel={`Save ${short} for later`}
            onPress={onSaveForLater}
            style={{ paddingHorizontal: theme.space[1] }}
          />
        </View>
      </View>
    </View>
  );
}

type BlockedCartLineProps = { line: PricedLine; onOpen: () => void; onRemove: () => void };

export function BlockedCartLine({ line, onOpen, onRemove }: BlockedCartLineProps) {
  const theme = useTheme();
  const rowStyle = useRowStyle();
  const { product } = line;
  const nameSlop = Math.max(0, (theme.size.hitTarget - NAME_LINE_HEIGHT) / 2);

  return (
    <View style={rowStyle}>
      <Pressable
        onPress={onOpen}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <ProductImage imageUrl={product.imageUrl} size={THUMB} radius={theme.radius.button} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[1] }}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={product.name}
          onPress={onOpen}
          hitSlop={{ top: nameSlop, bottom: nameSlop }}
          style={({ pressed }) => [{ alignSelf: "flex-start" }, pressed && { opacity: 0.6 }]}
        >
          <Text variant="cardName" font="medium" color="muted" numberOfLines={2}>
            {product.name}
          </Text>
        </Pressable>
        {line.colour ? (
          <Text variant="footnote" color="muted">
            {line.colour}
          </Text>
        ) : null}
        <Text variant="footnote" font="medium" color="deal">
          {unavailableLabel(product)}
        </Text>
        <SmallButton
          label="Remove"
          accessibilityLabel={`Remove ${shortName(product.name)} from cart`}
          onPress={onRemove}
          style={{ alignSelf: "flex-start", marginTop: theme.space[2] }}
        />
      </View>
    </View>
  );
}

type UnavailableCartLineProps = { colour?: string; onRemove: () => void };

export function UnavailableCartLine({ colour, onRemove }: UnavailableCartLineProps) {
  const theme = useTheme();
  const rowStyle = useRowStyle();
  return (
    <View style={rowStyle}>
      <ImagePlaceholder width={THUMB} height={THUMB} radius={theme.radius.button} />
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[1], justifyContent: "center" }}>
        <Text variant="cardName" font="medium" color="muted">
          {UNAVAILABLE_PRODUCT}
        </Text>
        {colour ? (
          <Text variant="footnote" color="muted">
            {colour}
          </Text>
        ) : null}
        <SmallButton
          label="Remove"
          accessibilityLabel="Remove unavailable product from cart"
          onPress={onRemove}
          style={{ alignSelf: "flex-start", marginTop: theme.space[2] }}
        />
      </View>
    </View>
  );
}
