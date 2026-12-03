import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/icon";
import { Text } from "@/components/text";
import type { User } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

export function initialsOf(user: Pick<User, "name" | "email">) {
  const words = user.name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  const letters = [first, last].map((word) => (word ? ([...word][0] ?? "") : "")).join("");
  return (letters || ([...user.email][0] ?? "")).toUpperCase();
}

type ProfileHeaderProps = {
  user: Pick<User, "name" | "email"> & { firstName: string };
  onPress: () => void;
};

export function ProfileHeader({ user, onPress }: ProfileHeaderProps) {
  const theme = useTheme();
  const greeting = `Hello, ${user.firstName}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${greeting}, ${user.email}`}
      accessibilityHint="Opens profile and security"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: theme.space[3.5],
        paddingTop: theme.space[1],
        paddingBottom: theme.space[4],
        paddingHorizontal: theme.size.screenX,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: theme.size.thumbM,
          height: theme.size.thumbM,
          borderRadius: theme.radius.round,
          backgroundColor: theme.c.wash,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text font="semibold" style={{ fontSize: 18, lineHeight: 22 }}>
          {initialsOf(user)}
        </Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[0.5] }}>
        <Text font="semibold" numberOfLines={1} style={{ fontSize: 20, lineHeight: 26, letterSpacing: -0.2 }}>
          {greeting}
        </Text>
        <Text color="muted" numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 19 }}>
          {user.email}
        </Text>
      </View>
      <Icon icon={ChevronRight} size={18} color="faint" />
    </Pressable>
  );
}
