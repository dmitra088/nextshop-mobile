import ChevronLeft from "lucide-react-native/icons/chevron-left";
import Lock from "lucide-react-native/icons/lock";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";
import { Wordmark } from "./wordmark";

type CheckoutHeaderProps = { onClose: () => void; style?: StyleProp<ViewStyle> };

export function CheckoutHeader({ onClose, style }: CheckoutHeaderProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          height: theme.size.header,
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: theme.space[0.5],
          paddingRight: theme.space[3.5],
          borderBottomWidth: 1,
          borderBottomColor: theme.c.line1,
        },
        style,
      ]}
    >
      <View
        style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", pointerEvents: "none" }]}
      >
        <Wordmark size={17} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Leave checkout, back to cart"
        onPress={onClose}
        style={({ pressed }) => ({
          height: theme.size.hitTarget,
          flexDirection: "row",
          alignItems: "center",
          paddingRight: theme.space[2.5],
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Icon icon={ChevronLeft} size={28} />
        <Text style={{ fontSize: 16, lineHeight: 20 }}>Cart</Text>
      </Pressable>
      <View
        accessible
        accessibilityLabel="Secure checkout"
        style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 5 }}
      >
        <Icon icon={Lock} size={15} color="muted" />
        <Text variant="footnote" color="muted" font="medium">
          Secure
        </Text>
      </View>
    </View>
  );
}
