import { View } from "react-native";

import { Text } from "@/components/text";
import { TextLink } from "@/components/text-link";
import { useTheme } from "@/theme/use-theme";

const NOTE_TEXT = { fontSize: 13, lineHeight: 19 };

export function TrackParcelNote({ onTrack }: { onTrack: () => void }) {
  const theme = useTheme();

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
        paddingVertical: theme.space[3.5],
        paddingHorizontal: theme.space[4],
      }}
    >
      <Text color="muted" style={NOTE_TEXT}>
        <Text font="semibold" style={NOTE_TEXT}>
          Just tracking a parcel?
        </Text>
        {" No account needed — "}
        <TextLink inline label="track your order" weight="regular" onPress={onTrack} />
        {" with the order number and email."}
      </Text>
    </View>
  );
}
