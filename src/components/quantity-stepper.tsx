import type { LucideIcon } from "lucide-react-native";
import Minus from "lucide-react-native/icons/minus";
import Plus from "lucide-react-native/icons/plus";
import Trash2 from "lucide-react-native/icons/trash-2";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { MAX_QTY, MIN_QTY, clampQty } from "@/domain/cart";
import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

type QuantityStepperProps = {
  qty: number;
  name: string;
  onChange: (qty: number) => void;
  onRemove: () => void;
  style?: StyleProp<ViewStyle>;
};

export function QuantityStepper({ qty, name, onChange, onRemove, style }: QuantityStepperProps) {
  const theme = useTheme();
  const atMin = qty <= MIN_QTY;
  const atMax = qty >= MAX_QTY;

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          height: theme.size.hitTarget,
        },
        style,
      ]}
    >
      <StepperButton
        icon={atMin ? Trash2 : Minus}
        label={atMin ? `Remove ${name}` : `Decrease quantity of ${name}`}
        onPress={atMin ? onRemove : () => onChange(clampQty(qty - 1))}
      />
      <Text
        font="semibold"
        accessibilityLabel={`Quantity, ${qty}`}
        style={{ minWidth: 24, textAlign: "center", fontSize: 15, lineHeight: 20 }}
      >
        {qty}
      </Text>
      <StepperButton
        icon={Plus}
        label={`Increase quantity of ${name}`}
        disabled={atMax}
        onPress={() => onChange(clampQty(qty + 1))}
      />
      <View
        testID="quantity-stepper-outline"
        style={[
          StyleSheet.absoluteFill,
          { pointerEvents: "none", borderWidth: 1, borderColor: theme.c.line3, borderRadius: theme.radius.button },
        ]}
      />
    </View>
  );
}

type StepperButtonProps = { icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean };

function StepperButton({ icon, label, onPress, disabled = false }: StepperButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: theme.size.hitTarget,
        height: theme.size.hitTarget,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: theme.radius.button,
        backgroundColor: pressed ? theme.c.wash : "transparent",
      })}
    >
      <Icon icon={icon} size={18} color={disabled ? "faint" : "muted"} />
    </Pressable>
  );
}
