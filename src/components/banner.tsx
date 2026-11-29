import CircleAlert from "lucide-react-native/icons/circle-alert";
import Info from "lucide-react-native/icons/info";
import { useEffect } from "react";
import { AccessibilityInfo, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

type BannerProps = {
  tone: "error" | "info";
  children: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Banner({ tone, children, style, testID }: BannerProps) {
  const theme = useTheme();
  const error = tone === "error";

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(children);
  }, [children]);

  return (
    <View
      accessible
      accessibilityRole={error ? "alert" : "text"}
      accessibilityLabel={children}
      accessibilityLiveRegion="polite"
      testID={testID}
      style={[
        {
          flexDirection: "row",
          alignItems: "flex-start",
          gap: theme.space[2.5],
          paddingVertical: theme.space[3],
          paddingHorizontal: theme.space[3.5],
          borderRadius: theme.radius.button,
          backgroundColor: error ? theme.c.dealSoft : theme.c.accentSoft,
        },
        style,
      ]}
    >
      <Icon
        icon={error ? CircleAlert : Info}
        size={18}
        color={error ? "deal" : "accentStrong"}
        style={{ marginTop: 1 }}
      />
      <Text font="medium" color={error ? "deal" : "accentStrong"} style={{ flex: 1, fontSize: 13.5, lineHeight: 20 }}>
        {children}
      </Text>
    </View>
  );
}
