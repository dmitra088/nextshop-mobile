import MapPin from "lucide-react-native/icons/map-pin";
import { View } from "react-native";

import { Icon } from "@/components/icon";
import { Text } from "@/components/text";
import { TextLink } from "@/components/text-link";
import { formatAddress } from "@/domain/checkout";
import type { Address } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

export const shipToLine = (address: Address) => `${address.name} · ${formatAddress(address)}`;

type ShipToCardProps = { address: Address; onChange: () => void };

export function ShipToCard({ address, onChange }: ShipToCardProps) {
  const theme = useTheme();
  const summary = shipToLine(address);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: theme.space[3],
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.space[3.5],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
      }}
    >
      <Icon icon={MapPin} size={19} color="muted" style={{ marginTop: theme.space[0.5] }} />
      <View accessible accessibilityLabel={`Ship to, ${summary}`} style={{ flex: 1, minWidth: 0, gap: theme.space[1] }}>
        <Text variant="overline" color="subtle" style={{ fontSize: 10, lineHeight: 12, letterSpacing: 1.2 }}>
          Ship to
        </Text>
        <Text style={{ fontSize: 13.5, lineHeight: 19 }}>{summary}</Text>
      </View>
      <TextLink label="Change" size={13.5} onPress={onChange} accessibilityLabel="Change ship to" />
    </View>
  );
}
