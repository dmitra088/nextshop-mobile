import { Pressable, ScrollView, View } from "react-native";

import { ImagePlaceholder } from "@/components/image-placeholder";
import { Text } from "@/components/text";
import type { Department } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

const TILE_WIDTH = 80;
const TILE_SIZE = 64;
const SKELETON_TILES = ["one", "two", "three", "four", "five"] as const;

type DepartmentTilesProps = {
  departments: readonly Department[];
  onSelect: (slug: string) => void;
};

export function DepartmentTiles({ departments, onSelect }: DepartmentTilesProps) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: theme.space[2.5], paddingHorizontal: theme.size.screenX }}
    >
      {departments.map((department) => (
        <Pressable
          key={department.slug}
          accessibilityRole="button"
          accessibilityLabel={department.name}
          onPress={() => onSelect(department.slug)}
          style={({ pressed }) => [
            { width: TILE_WIDTH, alignItems: "center", gap: theme.space[2] },
            pressed && { opacity: 0.7 },
          ]}
        >
          <ImagePlaceholder width={TILE_SIZE} height={TILE_SIZE} radius={theme.radius.card} />
          <Text variant="footnote" font="medium" numberOfLines={2} style={{ lineHeight: 16, textAlign: "center" }}>
            {department.name}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function DepartmentTilesSkeleton() {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{
        flexDirection: "row",
        gap: theme.space[2.5],
        paddingHorizontal: theme.size.screenX,
        overflow: "hidden",
      }}
    >
      {SKELETON_TILES.map((slot) => (
        <View key={slot} style={{ width: TILE_WIDTH, alignItems: "center", gap: theme.space[2] }}>
          <ImagePlaceholder width={TILE_SIZE} height={TILE_SIZE} radius={theme.radius.card} />
          <View style={{ height: 16 }} />
        </View>
      ))}
    </View>
  );
}
