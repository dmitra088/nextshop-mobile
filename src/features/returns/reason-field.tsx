import ChevronDown from "lucide-react-native/icons/chevron-down";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/icon";
import { OptionSheet } from "@/components/option-sheet";
import { Text } from "@/components/text";
import { RETURN_REASONS, type ReturnReason } from "@/domain/orders";
import { useTheme } from "@/theme/use-theme";

const REASON_LABEL = "Reason for return";

const REASON_PLACEHOLDER = "Select a reason";

const REASON_OPTIONS = RETURN_REASONS.map((reason) => ({ value: reason, label: reason }));

type ReasonFieldProps = {
  value: ReturnReason | undefined;
  onChange: (reason: ReturnReason) => void;
  error?: string;
  disabled?: boolean;
};

export function ReasonField({ value, onChange, error, disabled = false }: ReasonFieldProps) {
  const theme = useTheme();
  const { c } = theme;
  const [choosing, setChoosing] = useState(false);
  const invalid = error !== undefined;
  const borderWidth = invalid ? 1.5 : 1;

  return (
    <View style={{ gap: theme.space[1.5] }}>
      <Text variant="label" color="muted">
        {REASON_LABEL}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={REASON_LABEL}
        accessibilityValue={{ text: value ?? REASON_PLACEHOLDER }}
        accessibilityHint={error ?? "Opens the list of reasons"}
        accessibilityState={{ disabled, expanded: choosing }}
        disabled={disabled}
        onPress={() => setChoosing(true)}
        style={({ pressed }) => ({
          minHeight: theme.size.control,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[2.5],
          paddingHorizontal: theme.space[3.5] - (borderWidth - 1),
          borderWidth,
          borderColor: invalid ? c.deal : c.field,
          borderRadius: theme.radius.input,
          backgroundColor: pressed ? c.wash : c.card,
        })}
      >
        <Text variant="input" color={value ? "ink" : "subtle"} style={{ flex: 1 }}>
          {value ?? REASON_PLACEHOLDER}
        </Text>
        <Icon icon={ChevronDown} size={18} color="muted" />
      </Pressable>
      <OptionSheet
        visible={choosing}
        title={REASON_LABEL}
        options={REASON_OPTIONS}
        value={value}
        onSelect={onChange}
        onClose={() => setChoosing(false)}
      />
    </View>
  );
}
