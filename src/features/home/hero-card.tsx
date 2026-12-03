import { View } from "react-native";

import { Button } from "@/components/button";
import { ImagePlaceholder } from "@/components/image-placeholder";
import { Text } from "@/components/text";
import { useTheme } from "@/theme/use-theme";

const HERO_TITLE = "Autumn edit";
const HERO_BLURB = "New season. Free 30-day returns on everything.";
const HERO_ACTION = "Shop today's deals";

const HERO_HEIGHT = 148;
const HERO_IMAGE_WIDTH = 132;
const HERO_TEXT_INSET = 18;

type HeroCardProps = { onShopDeals: () => void };

export function HeroCard({ onShopDeals }: HeroCardProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        marginTop: theme.space[1],
        marginHorizontal: theme.size.screenX,
        minHeight: HERO_HEIGHT,
        flexDirection: "row",
        borderRadius: theme.radius.card,
        overflow: "hidden",
        backgroundColor: theme.c.wash,
      }}
    >
      <View
        style={{
          flex: 1,
          minWidth: 0,
          justifyContent: "center",
          gap: theme.space[1.5],
          paddingVertical: theme.space[3.5],
          paddingRight: theme.space[3.5],
          paddingLeft: HERO_TEXT_INSET,
        }}
      >
        <Text variant="title" accessibilityRole="header" style={{ lineHeight: 26 }}>
          {HERO_TITLE}
        </Text>
        <Text variant="label" color="muted" style={{ lineHeight: 18 }}>
          {HERO_BLURB}
        </Text>
        <Button
          label={HERO_ACTION}
          size="small"
          fullWidth={false}
          onPress={onShopDeals}
          style={{ marginTop: theme.space[0.5] }}
        />
      </View>
      <ImagePlaceholder width={HERO_IMAGE_WIDTH} radius={0} label="SEASONAL HERO" style={{ alignSelf: "stretch" }} />
    </View>
  );
}
