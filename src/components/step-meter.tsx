import Check from "lucide-react-native/icons/check";
import { Fragment } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { STEP_LABELS, type StepNumber } from "@/domain/checkout";
import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

type StepMeterProps = {
  current: StepNumber;
  onStepPress?: (step: StepNumber) => void;
  style?: StyleProp<ViewStyle>;
};

const STEPS = [
  { step: 1, label: STEP_LABELS[0] },
  { step: 2, label: STEP_LABELS[1] },
  { step: 3, label: STEP_LABELS[2] },
] as const satisfies readonly { step: StepNumber; label: string }[];

export function StepMeter({ current, onStepPress, style }: StepMeterProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          minHeight: theme.size.header,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[2.5],
          paddingHorizontal: theme.size.screenX,
          borderBottomWidth: 1,
          borderBottomColor: theme.c.line1,
        },
        style,
      ]}
    >
      {STEPS.map(({ label, step }) => (
        <Fragment key={step}>
          {step > 1 ? (
            <View style={{ flex: 1, height: 1, backgroundColor: current >= step ? theme.c.ink : theme.c.line3 }} />
          ) : null}
          <StepItem label={label} step={step} current={current} onStepPress={onStepPress} />
        </Fragment>
      ))}
    </View>
  );
}

type StepItemProps = {
  label: string;
  step: StepNumber;
  current: StepNumber;
  onStepPress?: (step: StepNumber) => void;
};

function StepItem({ label, step, current, onStepPress }: StepItemProps) {
  const theme = useTheme();
  const { c } = theme;
  const done = step < current;
  const active = step === current;
  const reached = done || active;

  const dot = (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: reached ? c.ink : "transparent",
        borderWidth: reached ? 0 : 1.5,
        borderColor: c.line4,
      }}
    >
      {done ? (
        <Icon icon={Check} size={14} color="onInk" />
      ) : (
        <Text
          color={reached ? "onInk" : "subtle"}
          font={reached ? "semibold" : "medium"}
          maxFontSizeMultiplier={1.3}
          style={{ fontSize: 12, lineHeight: 14 }}
        >
          {step}
        </Text>
      )}
    </View>
  );

  const text = (
    <Text
      color={reached ? "ink" : "subtle"}
      font={active ? "semibold" : done ? "medium" : "regular"}
      numberOfLines={1}
      style={{ fontSize: 13.5, lineHeight: 18 }}
    >
      {label}
    </Text>
  );

  const row = {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space[2],
    minHeight: theme.size.hitTarget,
  } as const;

  if (done && onStepPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Back to ${label}`}
        onPress={() => onStepPress(step)}
        style={({ pressed }) => [row, pressed && { opacity: 0.6 }]}
      >
        {dot}
        {text}
      </Pressable>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={`${label}, step ${step} of ${STEPS.length}`}
      accessibilityState={active ? { selected: true } : undefined}
      style={row}
    >
      {dot}
      {text}
    </View>
  );
}
