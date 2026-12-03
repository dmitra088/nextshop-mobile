import { FlatList, View } from "react-native";

import { CardGap } from "@/components/list-gaps";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { addressKey } from "@/domain/checkout";
import type { Address } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

import { useShippedAddresses } from "./use-shipped-addresses";

export const ADDRESSES_INTRO = "Addresses you've shipped to. Add a new one during checkout.";

const MOST_RECENT = "Most recent";

const ADDRESS_LINE_HEIGHT = 23;

type AddressCardProps = { address: Address; mostRecent: boolean };

function AddressCard({ address, mostRecent }: AddressCardProps) {
  const theme = useTheme();
  const lines = [address.line1, `${address.city} ${address.postcode}`, address.phone];
  const label = [mostRecent ? MOST_RECENT : undefined, address.name, ...lines].filter(Boolean).join(", ");

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        padding: theme.space[5],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
      }}
    >
      {mostRecent ? (
        <Text variant="overline" color="subtle" style={{ marginBottom: theme.space[2] }}>
          {MOST_RECENT}
        </Text>
      ) : null}
      <Text variant="callout" font="semibold" style={{ lineHeight: ADDRESS_LINE_HEIGHT }}>
        {address.name}
      </Text>
      <Text variant="callout" color="muted" style={{ lineHeight: ADDRESS_LINE_HEIGHT }}>
        {lines.join("\n")}
      </Text>
    </View>
  );
}

export function AddressesScreen() {
  const theme = useTheme();
  const addresses = useShippedAddresses();

  const placeholder = addresses.isPending ? (
    <LoadingState label="Loading addresses" />
  ) : addresses.isError ? (
    <ErrorState
      message={addresses.error?.message}
      retrying={addresses.isRefetching}
      onRetry={() => addresses.refetch()}
    />
  ) : undefined;

  return (
    <Screen edges={[]} testID="screen-addresses">
      <FlatList
        data={addresses.data ?? []}
        keyExtractor={addressKey}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[8],
        }}
        ListHeaderComponent={
          <Text variant="callout" color="muted" style={{ marginBottom: theme.space[6] }}>
            {ADDRESSES_INTRO}
          </Text>
        }
        ItemSeparatorComponent={CardGap}
        ListEmptyComponent={placeholder}
        renderItem={({ item, index }) => <AddressCard address={item} mostRecent={index === 0} />}
      />
    </Screen>
  );
}
