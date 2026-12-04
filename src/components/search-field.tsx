import Search from "lucide-react-native/icons/search";
import X from "lucide-react-native/icons/x";
import { useRef, useState } from "react";
import { Pressable, TextInput, View, type StyleProp, type TextInputInstance, type ViewStyle } from "react-native";

import { MAX_SEARCH_LENGTH } from "@/lib/search";
import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

const PLACEHOLDER = "Search 5,000+ products";

type PressableSearchFieldProps = {
  mode: "pressable";
  onPress: () => void;
  placeholder?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type InputSearchFieldProps = {
  mode: "input";
  value: string;
  onChangeText: (text: string) => void;
  onSubmitEditing?: () => void;
  onClear?: () => void;
  autoFocus?: boolean;
  placeholder?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export type SearchFieldProps = PressableSearchFieldProps | InputSearchFieldProps;

export function SearchField(props: SearchFieldProps) {
  return props.mode === "pressable" ? <PressableSearchField {...props} /> : <InputSearchField {...props} />;
}

function PressableSearchField({
  onPress,
  placeholder = PLACEHOLDER,
  accessibilityLabel = "Search products",
  style,
  testID,
}: PressableSearchFieldProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          minHeight: theme.size.hitTarget,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[2.5],
          paddingHorizontal: theme.space[3.5],
          borderWidth: 1.5,
          borderColor: theme.c.line3,
          borderRadius: theme.radius.button,
          backgroundColor: pressed ? theme.c.wash : theme.c.card,
        },
        style,
      ]}
    >
      <Icon icon={Search} size={19} />
      <Text color="subtle" numberOfLines={1} style={{ flex: 1, lineHeight: 20 }}>
        {placeholder}
      </Text>
    </Pressable>
  );
}

function InputSearchField({
  value,
  onChangeText,
  onSubmitEditing,
  onClear,
  autoFocus = false,
  placeholder = PLACEHOLDER,
  accessibilityLabel = "Search products",
  style,
  testID,
}: InputSearchFieldProps) {
  const theme = useTheme();
  const { c } = theme;
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);

  const clear = () => {
    if (onClear) onClear();
    else onChangeText("");
    inputRef.current?.focus();
  };

  return (
    <View style={[{ justifyContent: "center" }, style]}>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        placeholder={placeholder}
        placeholderTextColor={c.subtle}
        selectionColor={c.accent}
        cursorColor={c.accent}
        returnKeyType="search"
        maxLength={MAX_SEARCH_LENGTH}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        style={{
          minHeight: theme.size.hitTarget,
          borderWidth: 1.5,
          borderColor: focused ? c.ink : c.line3,
          borderRadius: theme.radius.button,
          backgroundColor: c.card,
          color: c.ink,
          fontFamily: theme.fonts.regular,
          fontSize: theme.type.input.fontSize,
          paddingLeft: 40,
          paddingRight: theme.size.hitTarget,
          paddingVertical: 0,
          textAlignVertical: "center",
        }}
      />
      <View style={{ position: "absolute", left: theme.space[3], pointerEvents: "none" }}>
        <Icon icon={Search} size={19} />
      </View>
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={clear}
          style={{
            position: "absolute",
            right: 0,
            width: theme.size.hitTarget,
            height: theme.size.hitTarget,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: c.wash,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon icon={X} size={13} color="muted" />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}
