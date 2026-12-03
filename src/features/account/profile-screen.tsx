import { useState } from "react";
import { View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { toAppError } from "@/data/errors";
import { useUpdateProfile } from "@/data/queries/account";
import { ConnectedAccounts } from "@/features/account/signed-in/connected-accounts";
import { SIGN_OUT_MESSAGE, useConfirmSignOut } from "@/features/account/signed-in/use-confirm-sign-out";
import { useSession } from "@/store/session";
import { useTheme } from "@/theme/use-theme";

export const PROFILE_UPDATED = "Profile updated.";

export const NAME_REQUIRED = "Enter your name.";

export const EMAIL_NOTE = "Contact support to change the email on your account.";

const NAME_MAX_LENGTH = 100;

export function ProfileScreen() {
  const theme = useTheme();
  const user = useSession((state) => state.user);
  const updateProfile = useUpdateProfile();
  const confirmSignOut = useConfirmSignOut();
  const [name, setName] = useState(user?.name ?? "");
  const [nameError, setNameError] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [saved, setSaved] = useState(false);
  const saving = updateProfile.isPending;

  const changeName = (value: string) => {
    setName(value);
    setSaved(false);
    setNameError(undefined);
  };

  const save = async () => {
    if (saving) return;
    const value = name.trim();
    setSaved(false);
    setFailure(undefined);
    if (!value) {
      setNameError(NAME_REQUIRED);
      return;
    }
    setNameError(undefined);
    try {
      const updated = await updateProfile.mutateAsync({ name: value });
      setName(updated.name);
      setSaved(true);
    } catch (error) {
      setFailure(toAppError(error).message);
    }
  };

  const section = {
    gap: theme.space[3],
    paddingTop: theme.space[6],
    borderTopWidth: 1,
    borderTopColor: theme.c.line1,
  };

  return (
    <Screen edges={[]} testID="screen-profile">
      <KeyboardAwareScrollView
        bottomOffset={theme.space[6]}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: theme.space[8],
          paddingTop: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[8],
        }}
      >
        <View style={{ gap: theme.space[4] }}>
          {saved ? <Banner tone="info">{PROFILE_UPDATED}</Banner> : null}
          <TextField
            label="Name"
            value={name}
            onChangeText={changeName}
            error={nameError}
            readOnly={saving}
            maxLength={NAME_MAX_LENGTH}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <TextField label="Email" value={user?.email ?? ""} readOnly hint={EMAIL_NOTE} />
          {failure ? <Banner tone="error">{failure}</Banner> : null}
          <Button label="Save changes" loadingLabel="Saving…" loading={saving} onPress={save} />
        </View>
        <View style={section}>
          <ConnectedAccounts />
        </View>
        <View style={section}>
          <Text variant="headline" accessibilityRole="header">
            Sign out
          </Text>
          <Text variant="callout" color="muted">
            {SIGN_OUT_MESSAGE}
          </Text>
          <Button variant="secondary" size="small" label="Sign out" fullWidth={false} onPress={confirmSignOut} />
        </View>
      </KeyboardAwareScrollView>
    </Screen>
  );
}
