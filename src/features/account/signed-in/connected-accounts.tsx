import { Platform, View } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { Text } from "@/components/text";
import { useConnectedAccounts } from "@/data/queries/account";
import type { AuthProvider } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

type ConnectedProvider = { provider: AuthProvider; label: string };

const APPLE: ConnectedProvider = { provider: "apple", label: "Apple" };

const GOOGLE: ConnectedProvider = { provider: "google", label: "Google" };

const CONNECTED_PROVIDERS = Platform.OS === "ios" ? [APPLE, GOOGLE] : [GOOGLE];

const connectionLabel = (connected: boolean) => (connected ? "Connected" : "Not connected");

export function ConnectedAccounts() {
  const theme = useTheme();
  const accounts = useConnectedAccounts();

  const body = accounts.isPending ? (
    <LoadingState label="Loading connected accounts" style={{ flex: 0 }} />
  ) : accounts.isError ? (
    <ErrorState message={accounts.error.message} retrying={accounts.isRefetching} onRetry={() => accounts.refetch()} />
  ) : (
    <View style={{ borderWidth: 1, borderColor: theme.c.line2, borderRadius: theme.radius.card }}>
      {CONNECTED_PROVIDERS.map(({ provider, label }, index) => {
        const status = connectionLabel(accounts.data.includes(provider));
        return (
          <View
            key={provider}
            accessible
            accessibilityLabel={`${label}, ${status}`}
            style={[
              {
                minHeight: 52,
                flexDirection: "row",
                alignItems: "center",
                gap: theme.space[3],
                paddingHorizontal: theme.space[4],
              },
              index < CONNECTED_PROVIDERS.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.c.line1 },
            ]}
          >
            <Text font="medium" style={{ flex: 1 }}>
              {label}
            </Text>
            <Text variant="callout" color="muted">
              {status}
            </Text>
          </View>
        );
      })}
    </View>
  );

  return (
    <View style={{ gap: theme.space[3] }}>
      <Text variant="headline" accessibilityRole="header">
        Connected accounts
      </Text>
      {body}
    </View>
  );
}
