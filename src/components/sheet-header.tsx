import ChevronLeft from "lucide-react-native/icons/chevron-left";
import X from "lucide-react-native/icons/x";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { IconButton } from "./icon-button";
import { Wordmark } from "./wordmark";

type SheetHeaderProps = {
  left: "close" | "back";
  onPress: () => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
};

export function SheetHeader({ left, onPress, accessibilityLabel, style }: SheetHeaderProps) {
  const theme = useTheme();
  const back = left === "back";
  return (
    <View
      style={[
        {
          height: theme.size.header,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: theme.space[2],
        },
        style,
      ]}
    >
      <IconButton
        icon={back ? ChevronLeft : X}
        size={back ? 26 : theme.size.icon}
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
      />
      <Wordmark size={18} />
      <View style={{ width: theme.size.hitTarget, height: theme.size.hitTarget }} />
    </View>
  );
}
