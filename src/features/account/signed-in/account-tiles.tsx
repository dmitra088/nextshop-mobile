import { Pressable, View } from "react-native";

import { Text } from "@/components/text";
import { fmtCount } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

type AccountTile = { label: string; count: number | undefined; onPress: () => void };

const UNKNOWN_COUNT = "–";

export function AccountTiles({ tiles }: { tiles: readonly AccountTile[] }) {
  const theme = useTheme();

  return (
    <View style={{ flexDirection: "row", gap: theme.space[2.5], paddingHorizontal: theme.size.screenX }}>
      {tiles.map((tile) => {
        const value = tile.count === undefined ? UNKNOWN_COUNT : fmtCount(tile.count);
        return (
          <Pressable
            key={tile.label}
            accessibilityRole="button"
            accessibilityLabel={tile.count === undefined ? tile.label : `${tile.label}, ${value}`}
            accessibilityState={{ busy: tile.count === undefined }}
            onPress={tile.onPress}
            style={({ pressed }) => ({
              flex: 1,
              minWidth: 0,
              gap: theme.space[0.5],
              padding: theme.space[3],
              borderWidth: 1,
              borderColor: theme.c.line2,
              borderRadius: theme.radius.card,
              backgroundColor: pressed ? theme.c.wash : theme.c.card,
            })}
          >
            <Text variant="title" numberOfLines={1}>
              {value}
            </Text>
            <Text variant="footnote" color="muted">
              {tile.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
