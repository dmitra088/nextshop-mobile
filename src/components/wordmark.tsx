import { Text } from "./text";

type WordmarkProps = { size?: 17 | 18 | 21 };

export function Wordmark({ size = 18 }: WordmarkProps) {
  return (
    <Text
      variant="wordmark"
      accessibilityRole="header"
      style={{ fontSize: size, lineHeight: size + 4, letterSpacing: -0.02 * size }}
    >
      NextShop
    </Text>
  );
}
