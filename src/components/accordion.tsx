import ChevronDown from "lucide-react-native/icons/chevron-down";
import { useState, type ReactNode } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

type AccordionProps = {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  expanded?: boolean;
  onToggle?: (expanded: boolean) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Accordion({ title, children, defaultOpen = false, expanded, onToggle, style, testID }: AccordionProps) {
  const theme = useTheme();
  const [openState, setOpenState] = useState(defaultOpen);
  const open = expanded ?? openState;

  const toggle = () => {
    setOpenState(!open);
    onToggle?.(!open);
  };

  return (
    <View testID={testID} style={[{ borderBottomWidth: 1, borderBottomColor: theme.c.line1 }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        onPress={toggle}
        style={({ pressed }) => ({
          minHeight: 52,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[3],
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text font="semibold" style={{ flex: 1, lineHeight: 20 }}>
          {title}
        </Text>
        <Icon
          icon={ChevronDown}
          size={18}
          color="muted"
          style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
        />
      </Pressable>
      {open ? <View style={{ paddingBottom: theme.space[4] }}>{children}</View> : null}
    </View>
  );
}
