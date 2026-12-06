import { View } from "react-native";

import { LinkedText } from "@/components/text-link";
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
      <LinkedText
        size={NOTE_TEXT}
        color="muted"
        linkWeight="regular"
        parts={[
          { text: "Just tracking a parcel?", font: "semibold", color: "ink" },
          " No account needed — ",
          { link: "track your order", onPress: onTrack },
          " with the order number and email.",
        ]}
      />
    </View>
  );
}
