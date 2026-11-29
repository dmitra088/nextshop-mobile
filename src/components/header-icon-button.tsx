import type { LucideIcon } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, Pressable, useAnimatedValue, type StyleProp, type ViewStyle } from "react-native";

import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useTheme } from "@/theme/use-theme";

import { countLabel } from "./accessibility-labels";
import { CountBadge } from "./count-badge";
import { Icon } from "./icon";

type HeaderIconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  badge?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function HeaderIconButton({ icon, accessibilityLabel, onPress, badge, style, testID }: HeaderIconButtonProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useAnimatedValue(1);
  const previous = useRef(badge ?? 0);

  useEffect(() => {
    const count = badge ?? 0;
    const grew = count > previous.current;
    previous.current = count;
    if (!grew || reducedMotion) return;
    const pop = Animated.sequence([
      Animated.timing(scale, { toValue: 1.3, duration: 120, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
    ]);
    pop.start();
    return () => pop.stop();
  }, [badge, reducedMotion, scale]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={countLabel(accessibilityLabel, badge)}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          width: theme.size.hitTarget,
          height: theme.size.hitTarget,
          borderRadius: theme.size.hitTarget / 2,
          alignItems: "center",
          justifyContent: "center",
        },
        pressed && { backgroundColor: theme.c.wash },
        style,
      ]}
    >
      <Icon icon={icon} />
      {badge ? (
        <Animated.View
          style={{ position: "absolute", top: 5, right: 2, pointerEvents: "none", transform: [{ scale }] }}
        >
          <CountBadge count={badge} />
        </Animated.View>
      ) : null}
    </Pressable>
  );
}
