import Check from "lucide-react-native/icons/check";
import { Pressable, View } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { BottomSheet } from "./bottom-sheet";
import { Icon } from "./icon";
import { Text } from "./text";

export type SheetOption<T extends string> = { value: T; label: string };

type OptionSheetProps<T extends string> = {
  visible: boolean;
  title: string;
  options: readonly SheetOption<T>[];
  value: T | undefined;
  onSelect: (value: T) => void;
  onClose: () => void;
  testID?: string;
};

export function OptionSheet<T extends string>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
  testID,
}: OptionSheetProps<T>) {
  const theme = useTheme();

  const select = (next: T) => {
    onSelect(next);
    onClose();
  };

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose} testID={testID}>
      <View accessibilityRole="radiogroup" accessibilityLabel={title}>
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              onPress={() => select(option.value)}
              style={({ pressed }) => [
                {
                  minHeight: 52,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: theme.space[3],
                  paddingHorizontal: theme.size.sheetX,
                  backgroundColor: pressed ? theme.c.wash : "transparent",
                },
                index < options.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.c.line1 },
              ]}
            >
              <Text font={selected ? "semibold" : "regular"} style={{ flex: 1, lineHeight: 20 }}>
                {option.label}
              </Text>
              {selected ? <Icon icon={Check} size={20} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}
