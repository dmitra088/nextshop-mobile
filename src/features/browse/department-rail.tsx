import type { RefObject } from "react";
import { Pressable, ScrollView, View, type ScrollViewInstance } from "react-native";

import { Text } from "@/components/text";
import type { Department } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

const RAIL_WIDTH = 128;
const RAIL_EDGE = 3;

type DepartmentRailProps = {
  departments: readonly Department[];
  selected: string | undefined;
  onSelect: (slug: string) => void;
  scrollRef: RefObject<ScrollViewInstance | null>;
};

export function DepartmentRail({ departments, selected, onSelect, scrollRef }: DepartmentRailProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: RAIL_WIDTH,
        backgroundColor: theme.c.canvas,
        borderRightWidth: 1,
        borderRightColor: theme.c.line1,
      }}
    >
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
        {departments.map((department) => {
          const active = department.slug === selected;
          return (
            <Pressable
              key={department.slug}
              accessibilityRole="button"
              accessibilityLabel={department.name}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(department.slug)}
              style={({ pressed }) => ({
                minHeight: theme.size.control,
                justifyContent: "center",
                paddingHorizontal: theme.space[3],
                paddingVertical: theme.space[1],
                borderLeftWidth: RAIL_EDGE,
                borderLeftColor: active ? theme.c.ink : "transparent",
                backgroundColor: active ? theme.c.card : pressed ? theme.c.wash : "transparent",
              })}
            >
              <Text variant="callout" font={active ? "semibold" : "regular"} color={active ? "ink" : "muted"}>
                {department.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
