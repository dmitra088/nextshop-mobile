import ChevronDown from "lucide-react-native/icons/chevron-down";
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal";
import { Pressable, View, type ViewStyle } from "react-native";

import { Icon } from "@/components/icon";
import { Text } from "@/components/text";
import { sortLabel } from "@/domain/catalog-query";
import type { SortKey } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

type ListingToolbarProps = {
  sort: SortKey;
  activeFilters: number;
  onFilter: () => void;
  onSort: () => void;
};

const LABEL = { fontSize: 14, lineHeight: 18 };

export function ListingToolbar({ sort, activeFilters, onFilter, onSort }: ListingToolbarProps) {
  const theme = useTheme();
  const { c } = theme;
  const label = sortLabel(sort);

  const control = (pressed: boolean): ViewStyle => ({
    minHeight: theme.size.hitTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space[2],
    borderWidth: 1,
    borderColor: c.line3,
    borderRadius: theme.radius.button,
    backgroundColor: pressed ? c.wash : c.card,
  });

  return (
    <View
      style={{
        flexDirection: "row",
        gap: theme.space[2.5],
        paddingHorizontal: theme.size.screenX,
        paddingTop: theme.space[2.5],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={activeFilters > 0 ? `Filter, ${activeFilters} active` : "Filter"}
        onPress={onFilter}
        style={({ pressed }) => [control(pressed), { paddingHorizontal: theme.space[3.5] }]}
      >
        <Icon icon={SlidersHorizontal} size={18} />
        <Text font="medium" style={LABEL}>
          {activeFilters > 0 ? `Filter · ${activeFilters}` : "Filter"}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort, ${label}`}
        onPress={onSort}
        style={({ pressed }) => [
          control(pressed),
          { marginLeft: "auto", paddingLeft: theme.space[3.5], paddingRight: theme.space[3] },
        ]}
      >
        <Text color="muted" style={LABEL}>
          Sort
        </Text>
        <Text font="medium" style={LABEL}>
          {label}
        </Text>
        <Icon icon={ChevronDown} size={16} />
      </Pressable>
    </View>
  );
}
