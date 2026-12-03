import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { fmtCount, pluralize, stars } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { oneDecimal, ratingLabel } from "./accessibility-labels";
import { Text } from "./text";

type RatingProps = {
  rating: number;
  reviews: number;
  variant?: "compact" | "full";
  onPress?: () => void;
  accessible?: boolean;
  style?: StyleProp<ViewStyle>;
};

const FULL_TEXT = { fontSize: 13, lineHeight: 18 };

export function Rating({ rating, reviews, variant = "compact", onPress, accessible = true, style }: RatingProps) {
  const theme = useTheme();
  const label = ratingLabel(rating, reviews);
  const lineHeight = variant === "full" ? FULL_TEXT.lineHeight : theme.type.caption.lineHeight;

  const content =
    variant === "full" ? (
      <Text color="muted" style={FULL_TEXT}>
        {`${stars(rating)} ${oneDecimal(rating)} · `}
        <Text color="muted" style={[FULL_TEXT, { textDecorationLine: "underline" }]}>
          {pluralize(reviews, "review")}
        </Text>
      </Text>
    ) : (
      <Text variant="caption" color="muted">{`${stars(rating)} ${fmtCount(reviews)}`}</Text>
    );

  if (onPress) {
    const slop = Math.max(0, (theme.size.hitTarget - lineHeight) / 2);
    return (
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={label}
        onPress={onPress}
        hitSlop={{ top: slop, bottom: slop }}
        style={({ pressed }) => [{ alignSelf: "flex-start" }, pressed && { opacity: 0.6 }, style]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      accessible={accessible}
      accessibilityRole={accessible ? "text" : undefined}
      accessibilityLabel={accessible ? label : undefined}
      style={style}
    >
      {content}
    </View>
  );
}
