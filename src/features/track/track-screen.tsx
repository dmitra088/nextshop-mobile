import { useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { AccessibilityInfo, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { LinkedText } from "@/components/text-link";
import { useTrackOrder } from "@/data/queries/orders";
import { statusLabel } from "@/domain/orders";
import type { Order } from "@/domain/types";
import { useRequireAccount } from "@/hooks/use-require-account";
import { firstParam } from "@/lib/params";
import { useTheme } from "@/theme/use-theme";

import { TrackResult } from "./track-result";

const TRACK_MISS = "We couldn't find an order with that number and email. Check both and try again.";

const SECTION_GAP = 18;

function announceFound(order: Order | null) {
  if (order) AccessibilityInfo.announceForAccessibility(`Order ${order.id}, ${statusLabel(order)}`);
}

export function TrackScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id?: string | string[]; email?: string | string[] }>();
  const requireAccount = useRequireAccount();
  const track = useTrackOrder();
  const emailRef = useRef<TextInputInstance>(null);
  const [orderId, setOrderId] = useState(() => firstParam(params.id) ?? "");
  const [email, setEmail] = useState(() => firstParam(params.email) ?? "");

  function submit() {
    if (track.isPending) return;
    track.mutate({ id: orderId, email }, { onSuccess: announceFound });
  }

  return (
    <Screen testID="screen-A6" edges={["bottom"]}>
      <KeyboardAwareScrollView
        contentInsetAdjustmentBehavior="automatic"
        bottomOffset={theme.size.control + theme.space[6]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: SECTION_GAP,
          paddingTop: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[6],
        }}
      >
        <Text color="muted">
          No sign-in needed. Enter your order number and the email address you checked out with.
        </Text>
        <View style={{ gap: theme.space[3.5] }}>
          <TextField
            label="Order number"
            placeholder="e.g. 1001"
            value={orderId}
            onChangeText={setOrderId}
            readOnly={track.isPending}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
          <TextField
            ref={emailRef}
            label="Email"
            value={email}
            onChangeText={setEmail}
            readOnly={track.isPending}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <Button label="Track order" loadingLabel="Looking up…" loading={track.isPending} onPress={submit} />
        </View>
        {track.isSuccess && track.data ? <TrackResult order={track.data} /> : null}
        {track.isSuccess && !track.data ? (
          <Banner key={track.submittedAt} tone="error">
            {TRACK_MISS}
          </Banner>
        ) : null}
        {track.isError ? (
          <Banner key={track.submittedAt} tone="error">
            {track.error.message}
          </Banner>
        ) : null}
        <LinkedText
          color="muted"
          size={{ fontSize: 13.5, lineHeight: 20 }}
          parts={[
            "Have an account? ",
            { link: "Your orders", onPress: () => requireAccount("/account/orders") },
            " shows every order with tracking, returns and receipts.",
          ]}
        />
      </KeyboardAwareScrollView>
    </Screen>
  );
}
