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

export function Rating({ rating, reviews, variant = "compact", onPress, accessible = true, style }: RatingProps) {
  const theme = useTheme();
  const label = ratingLabel(rating, reviews);

  const content =
    variant === "full" ? (
      <Text color="muted" style={{ fontSize: 13, lineHeight: 18 }}>
        {`${stars(rating)} ${oneDecimal(rating)} · `}
        <Text color="muted" style={{ fontSize: 13, lineHeight: 18, textDecorationLine: "underline" }}>
          {pluralize(reviews, "review")}
        </Text>
      </Text>
    ) : (
      <Text variant="caption" color="muted">{`${stars(rating)} ${fmtCount(reviews)}`}</Text>
    );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={label}
        onPress={onPress}
        hitSlop={{ top: theme.space[3], bottom: theme.space[3] }}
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
