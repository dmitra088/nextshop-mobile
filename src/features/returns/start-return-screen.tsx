import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { RowGap } from "@/components/list-gaps";
import { LoadingState } from "@/components/loading-state";
import { RadioCard } from "@/components/radio-card";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { TextLink } from "@/components/text-link";
import { toAppError } from "@/data/errors";
import { useRequestReturn, useReturnableItems } from "@/data/queries/account";
import {
  REFUND_OPTIONS,
  RETURN_REASON_ERROR,
  RETURN_STEPS,
  type RefundMethod,
  type ReturnReason,
} from "@/domain/orders";
import { firstParam } from "@/lib/params";
import { useTheme } from "@/theme/use-theme";

import { ReasonField } from "./reason-field";
import { preselectedChoice, returnChoices } from "./return-choices";
import { ReturnSteps } from "./return-steps";

export const NOTHING_ELIGIBLE = "Nothing is eligible for return right now.";

const HEADER_GAP = 22;

const FORM_GAP = 30;

function Legend({ step, title }: { step: number; title: string }) {
  return (
    <Text variant="headline" accessibilityRole="header">
      {`${step} · ${title}`}
    </Text>
  );
}

export function StartReturnScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ order?: string | string[]; item?: string | string[] }>();
  const returnable = useReturnableItems();
  const requestReturn = useRequestReturn();
  const [chosen, setChosen] = useState<string>();
  const [reason, setReason] = useState<ReturnReason>();
  const [refund, setRefund] = useState<RefundMethod>(REFUND_OPTIONS[0].value);
  const [reasonMissing, setReasonMissing] = useState(false);
  const [failure, setFailure] = useState<string>();

  const choices = returnChoices(returnable.data ?? []);
  const selected =
    choices.find((choice) => choice.value === chosen) ??
    preselectedChoice(choices, firstParam(params.order), firstParam(params.item));
  const reasonError = reasonMissing && !reason ? RETURN_REASON_ERROR : undefined;

  const submit = async () => {
    if (!selected || requestReturn.isPending) return;
    setFailure(undefined);
    if (!reason) {
      setReasonMissing(true);
      return;
    }
    try {
      await requestReturn.mutateAsync({
        orderId: selected.order.id,
        productId: selected.item.productId,
        reason,
        refund,
      });
      router.dismissTo({ pathname: "/account/returns", params: { started: selected.order.id } });
    } catch (error) {
      setFailure(toAppError(error).message);
    }
  };

  const cancel = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/account/returns");
  };

  const formEnd = (
    <View style={{ gap: FORM_GAP, marginTop: FORM_GAP }}>
      <View style={{ gap: theme.space[3] }}>
        <Legend step={2} title={RETURN_STEPS[1]} />
        <ReasonField value={reason} onChange={setReason} error={reasonError} disabled={requestReturn.isPending} />
      </View>
      <View style={{ gap: theme.space[3] }}>
        <Legend step={3} title={RETURN_STEPS[2]} />
        <View accessibilityRole="radiogroup" accessibilityLabel={RETURN_STEPS[2]} style={{ gap: theme.space[2.5] }}>
          {REFUND_OPTIONS.map((option) => (
            <RadioCard
              key={option.value}
              title={option.label}
              note={option.note}
              selected={option.value === refund}
              onPress={() => setRefund(option.value)}
            />
          ))}
        </View>
      </View>
      {reasonError ? <Banner tone="error">{reasonError}</Banner> : null}
      {failure ? <Banner tone="error">{failure}</Banner> : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: theme.space[5] }}>
        <TextLink
          label="Cancel"
          color="muted"
          size={13.5}
          underline={false}
          accessibilityRole="button"
          onPress={cancel}
        />
        <Button
          label="Submit return"
          loadingLabel="Submitting…"
          loading={requestReturn.isPending}
          fullWidth={false}
          onPress={submit}
          style={{ marginLeft: "auto" }}
        />
      </View>
    </View>
  );

  const placeholder = returnable.isPending ? (
    <LoadingState label="Loading returnable items" />
  ) : returnable.isError ? (
    <ErrorState
      message={returnable.error?.message}
      retrying={returnable.isRefetching}
      onRetry={() => returnable.refetch()}
    />
  ) : (
    <View style={{ gap: theme.space[2] }}>
      <Text variant="callout" color="muted">
        {NOTHING_ELIGIBLE}
      </Text>
      <TextLink
        label="Back to your orders"
        onPress={() => router.dismissTo("/account/orders")}
        style={{ alignSelf: "flex-start" }}
      />
    </View>
  );

  return (
    <Screen edges={[]} testID="screen-start-return">
      <FlatList
        data={choices}
        extraData={selected?.value}
        keyExtractor={(choice) => choice.value}
        renderItem={({ item: choice }) => (
          <RadioCard
            title={choice.item.name}
            note={`Order ${choice.order.id}`}
            selected={choice.value === selected?.value}
            onPress={() => setChosen(choice.value)}
          />
        )}
        ItemSeparatorComponent={RowGap}
        ListHeaderComponent={
          <View style={{ gap: HEADER_GAP, marginBottom: choices.length > 0 ? theme.space[3] : HEADER_GAP }}>
            <ReturnSteps />
            {choices.length > 0 ? <Legend step={1} title={RETURN_STEPS[0]} /> : null}
          </View>
        }
        ListEmptyComponent={placeholder}
        ListFooterComponent={choices.length > 0 ? formEnd : undefined}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[8],
        }}
      />
    </Screen>
  );
}
