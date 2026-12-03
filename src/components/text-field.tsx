import CircleAlert from "lucide-react-native/icons/circle-alert";
import { useState, type ReactNode, type Ref } from "react";
import {
  Pressable,
  TextInput,
  View,
  type StyleProp,
  type TextInputBlurEvent,
  type TextInputFocusEvent,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

export type TextFieldProps = Omit<
  TextInputProps,
  "style" | "editable" | "readOnly" | "secureTextEntry" | "forwardedRef"
> & {
  label: string;
  labelRight?: ReactNode;
  error?: string;
  hint?: string;
  secure?: boolean;
  secureName?: string;
  readOnly?: boolean;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<TextInputInstance>;
};

const SECURE_TOGGLE_WIDTH = 64;

export function TextField({
  label,
  labelRight,
  error,
  hint,
  secure = false,
  secureName = "password",
  readOnly = false,
  style,
  ref,
  onFocus,
  onBlur,
  accessibilityLabel,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const { c } = theme;
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderWidth = error || focused ? 1.5 : 1;
  const borderColor = error ? c.deal : focused ? c.ink : c.field;
  const inset = theme.space[3.5] - (borderWidth - 1);

  const handleFocus = (event: TextInputFocusEvent) => {
    setFocused(true);
    onFocus?.(event);
  };

  const handleBlur = (event: TextInputBlurEvent) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={[{ gap: theme.space[1.5] }, style]}>
      <View style={{ flexDirection: "row", alignItems: "center", minHeight: 16 }}>
        <Text variant="label" color="muted" style={{ flex: 1 }}>
          {label}
        </Text>
        {labelRight}
      </View>
      <View style={{ justifyContent: "center" }}>
        <TextInput
          ref={ref}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={error ?? hint}
          accessibilityState={{ disabled: readOnly }}
          editable={!readOnly}
          secureTextEntry={secure && !revealed}
          placeholderTextColor={c.subtle}
          selectionColor={c.accent}
          cursorColor={c.accent}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...inputProps}
          style={{
            height: theme.size.control,
            borderWidth,
            borderColor,
            borderRadius: theme.radius.input,
            backgroundColor: readOnly ? c.canvas : c.card,
            color: readOnly ? c.muted : c.ink,
            fontFamily: theme.fonts.regular,
            fontSize: theme.type.input.fontSize,
            paddingLeft: inset,
            paddingRight: secure ? SECURE_TOGGLE_WIDTH : inset,
            paddingVertical: 0,
            textAlignVertical: "center",
          }}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${revealed ? "Hide" : "Show"} ${secureName}`}
            onPress={() => setRevealed((value) => !value)}
            style={({ pressed }) => ({
              position: "absolute",
              right: 2,
              top: 2,
              height: theme.size.hitTarget,
              minWidth: theme.size.hitTarget,
              paddingHorizontal: theme.space[3],
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Text font="semibold" style={{ fontSize: 13, lineHeight: 16 }}>
              {revealed ? "Hide" : "Show"}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View
          accessibilityLiveRegion="polite"
          style={{ flexDirection: "row", alignItems: "center", gap: theme.space[1.5] }}
        >
          <Icon icon={CircleAlert} size={15} color="deal" />
          <Text variant="footnote" color="deal" font="medium" style={{ flex: 1 }}>
            {error}
          </Text>
        </View>
      ) : hint ? (
        <Text variant="footnote" color="subtle">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
