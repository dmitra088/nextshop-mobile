import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";
import { TextLink } from "./text-link";

export type FactRow = {
  label: string;
  value: string;
  sub?: string;
  onChange?: () => void;
};

type FactRowsProps = { rows: readonly FactRow[]; style?: StyleProp<ViewStyle> };

export function FactRows({ rows, style }: FactRowsProps) {
  const theme = useTheme();
  return (
    <View style={[{ borderWidth: 1, borderColor: theme.c.line2, borderRadius: theme.radius.card }, style]}>
      {rows.map((row, index) => (
        <View
          key={row.label}
          style={[
            {
              flexDirection: "row",
              alignItems: "flex-start",
              gap: theme.space[3],
              paddingVertical: 13,
              paddingHorizontal: theme.space[4],
            },
            index < rows.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.c.line1 },
          ]}
        >
          <View
            accessible
            accessibilityLabel={[row.label, row.value, row.sub].filter(Boolean).join(", ")}
            style={{ flex: 1, flexDirection: "row", gap: theme.space[3] }}
          >
            <Text font="semibold" style={{ width: 72, fontSize: 13.5, lineHeight: 19 }}>
              {row.label}
            </Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontSize: 13.5, lineHeight: 19 }}>{row.value}</Text>
              {row.sub ? (
                <Text color="muted" style={{ fontSize: 13.5, lineHeight: 19 }}>
                  {row.sub}
                </Text>
              ) : null}
            </View>
          </View>
          {row.onChange ? (
            <TextLink
              label="Change"
              size={13.5}
              onPress={row.onChange}
              accessibilityLabel={`Change ${row.label.toLowerCase()}`}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}
