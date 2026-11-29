import ChevronRight from "lucide-react-native/icons/chevron-right";
import type { ReactNode } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { money } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { ProductImage } from "./product-image";
import { Text } from "./text";

type OrderItemRowProps = {
  name: string;
  meta?: string;
  total?: number;
  thumb?: 44 | 48 | 52 | 56;
  imageUrl?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function OrderItemRow({
  name,
  meta,
  total,
  thumb = 52,
  imageUrl,
  onPress,
  accessibilityLabel,
  style,
}: OrderItemRowProps) {
  const theme = useTheme();
  const label =
    accessibilityLabel ?? [name, meta, total !== undefined ? money(total) : undefined].filter(Boolean).join(", ");
  const rowStyle: ViewStyle = { flexDirection: "row", alignItems: "center", gap: theme.space[3] };

  const content: ReactNode = (
    <>
      <ProductImage imageUrl={imageUrl} size={thumb} />
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[0.5] }}>
        <Text font="medium" numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>
          {name}
        </Text>
        {meta ? (
          <Text variant="footnote" color="muted">
            {meta}
          </Text>
        ) : null}
      </View>
      {total !== undefined ? (
        <Text font="medium" style={{ fontSize: 14, lineHeight: 19 }}>
          {money(total)}
        </Text>
      ) : null}
      {onPress ? <Icon icon={ChevronRight} size={18} color="faint" /> : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [rowStyle, pressed && { opacity: 0.7 }, style]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View accessible accessibilityLabel={label} style={[rowStyle, style]}>
      {content}
    </View>
  );
}
