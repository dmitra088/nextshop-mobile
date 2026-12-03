import { ScrollView } from "react-native";

import { Chip } from "@/components/chip";
import { useTheme } from "@/theme/use-theme";

type ChipItem = { key: string; label: string; selected: boolean; onPress: () => void };

export function ChipRow({ chips }: { chips: readonly ChipItem[] }) {
  const theme = useTheme();
  if (chips.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: theme.space[2], paddingHorizontal: theme.size.screenX, paddingTop: theme.space[3] }}
    >
      {chips.map((chip) => (
        <Chip key={chip.key} label={chip.label} selected={chip.selected} onPress={chip.onPress} />
      ))}
    </ScrollView>
  );
}
