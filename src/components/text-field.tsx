import CircleAlert from "lucide-react-native/icons/circle-alert";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import {
  Platform,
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
  "style" | "editable" | "readOnly" | "secureTextEntry" | "autoFocus" | "forwardedRef"
> & {
  label: string;
  labelRight?: ReactNode;
  error?: string;
  hint?: string;
  secure?: boolean;
  secureName?: string;
  readOnly?: boolean;
  focusRequest?: number;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<TextInputInstance>;
};

const SECURE_TOGGLE_WIDTH = 64;
const FOCUS_BY_REMOUNT = Platform.OS === "android";

export function TextField({
  label,
  labelRight,
  error,
  hint,
  secure = false,
  secureName = "password",
  readOnly = false,
  focusRequest,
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
  const [focusMount, setFocusMount] = useState({ request: focusRequest, readOnly, taken: focusRequest, key: 0 });
  const inputRef = useRef<TextInputInstance | null>(null);
  const focusedRequest = useRef(focusRequest);

  if (FOCUS_BY_REMOUNT && (focusRequest !== focusMount.request || readOnly !== focusMount.readOnly)) {
    const take = !readOnly && focusRequest !== undefined && focusRequest !== focusMount.taken;
    const remount = take && (focusMount.readOnly || !focused);
    setFocusMount({
      request: focusRequest,
      readOnly,
      taken: take ? focusRequest : focusMount.taken,
      key: remount ? focusMount.key + 1 : focusMount.key,
    });
  }

  useEffect(() => {
    if (FOCUS_BY_REMOUNT || readOnly || focusRequest === undefined || focusRequest === focusedRequest.current) return;
    focusedRequest.current = focusRequest;
    inputRef.current?.focus();
  }, [focusRequest, readOnly]);

  const attachInput = (input: TextInputInstance | null) => {
    inputRef.current = input;
    const cleanup = typeof ref === "function" ? ref(input) : undefined;
    if (ref && typeof ref !== "function") ref.current = input;
    return () => {
      inputRef.current = null;
      if (typeof cleanup === "function") cleanup();
      else if (typeof ref === "function") ref(null);
      else if (ref) ref.current = null;
    };
  };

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
          key={focusMount.key}
          ref={attachInput}
          autoFocus={focusMount.key > 0 || undefined}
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
            minHeight: theme.size.control,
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
              top: 0,
              bottom: 0,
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
