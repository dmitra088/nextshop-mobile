import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, useAnimatedValue } from "react-native";

import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type ToastProps = {
  visible: boolean;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  bottom?: number;
  testID?: string;
};

type ToastContent = { text: string; actionLabel?: string };

const ENTER_OFFSET = 12;

export function Toast({ visible, text, actionLabel, onAction, bottom = 16, testID }: ToastProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const progress = useAnimatedValue(visible ? 1 : 0);
  const [mounted, setMounted] = useState(visible);
  const [content, setContent] = useState<ToastContent>({ text, actionLabel });

  if (visible && !mounted) setMounted(true);
  if (visible && (content.text !== text || content.actionLabel !== actionLabel)) setContent({ text, actionLabel });

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 200 : 160,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
    return () => animation.stop();
  }, [visible, progress]);

  useEffect(() => {
    if (visible) AccessibilityInfo.announceForAccessibility(text);
  }, [visible, text]);

  if (!mounted) return null;

  const translateY = reducedMotion ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [ENTER_OFFSET, 0] });

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      testID={testID}
      style={{
        position: "absolute",
        left: theme.size.screenX,
        right: theme.size.screenX,
        bottom,
        opacity: progress,
        transform: [{ translateY }],
        pointerEvents: visible ? "auto" : "none",
        flexDirection: "row",
        alignItems: "center",
        gap: theme.space[3],
        minHeight: theme.size.control,
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.space[3.5],
        borderRadius: theme.radius.button,
        backgroundColor: theme.c.ink,
      }}
    >
      <Text color="onInk" font="medium" style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
        {content.text}
      </Text>
      {content.actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={content.actionLabel}
          onPress={onAction}
          hitSlop={{ top: theme.space[3], bottom: theme.space[3], left: theme.space[2], right: theme.space[2] }}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Text color="onInk" font="semibold" style={{ fontSize: 14, lineHeight: 20, textDecorationLine: "underline" }}>
            {content.actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
