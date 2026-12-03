import ChevronRight from "lucide-react-native/icons/chevron-right";
import type { RefObject } from "react";
import { Pressable, ScrollView, View, type ScrollViewInstance } from "react-native";

import { Icon } from "@/components/icon";
import { Text } from "@/components/text";
import type { Department } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

type DepartmentPaneProps = {
  department: Department;
  onOpen: (slugs: string[]) => void;
  scrollRef: RefObject<ScrollViewInstance | null>;
};

export function DepartmentPane({ department, onOpen, scrollRef }: DepartmentPaneProps) {
  const theme = useTheme();
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={{
        gap: theme.space[1],
        paddingTop: theme.space[4],
        paddingHorizontal: theme.space[4],
        paddingBottom: theme.space[6],
      }}
    >
      <View style={{ paddingBottom: theme.space[1.5] }}>
        <Text variant="overline" color="subtle" accessibilityRole="header">
          {department.name}
        </Text>
      </View>
      <PaneRow label={`Shop all ${department.name}`} emphasis onPress={() => onOpen([department.slug])} />
      {department.categories.map((category) => (
        <PaneRow key={category.slug} label={category.name} onPress={() => onOpen([department.slug, category.slug])} />
      ))}
    </ScrollView>
  );
}

type PaneRowProps = { label: string; emphasis?: boolean; onPress: () => void };

function PaneRow({ label, emphasis = false, onPress }: PaneRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: theme.size.control,
        flexDirection: "row",
        alignItems: "center",
        gap: theme.space[2],
        paddingVertical: theme.space[1],
        borderBottomWidth: 1,
        borderBottomColor: theme.c.line1,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text font={emphasis ? "semibold" : "regular"} style={{ flex: 1, lineHeight: 20 }}>
        {label}
      </Text>
      <Icon icon={ChevronRight} size={18} color="faint" />
    </Pressable>
  );
}
