import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import type { TextInputInstance } from "react-native";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { AUTH_MESSAGES } from "@/data/auth/messages";
import { toAppError } from "@/data/errors";
import { firstParam } from "@/lib/params";
import { useSession } from "@/store/session";
import { useTheme } from "@/theme/use-theme";

import { AuthSheet } from "./auth-sheet";
import { looksLikeEmail } from "./form-rules";
import { SheetIntro } from "./sheet-intro";
import { useFocusRequest } from "./use-focus-request";

const RESET_SENT = "If there's an account for that email, a reset link is on its way. It expires in one hour.";

type ResetStatus = "editing" | "sending" | "sent";

export function ForgotPasswordScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const requestPasswordReset = useSession((state) => state.requestPasswordReset);
  const requestFocus = useFocusRequest();
  const emailRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState(() => firstParam(params.email)?.trim() ?? "");
  const [status, setStatus] = useState<ResetStatus>("editing");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  async function submit() {
    if (status !== "editing") return;
    setAttempt((count) => count + 1);
    setError(undefined);
    if (!looksLikeEmail(email)) {
      setFieldError(AUTH_MESSAGES.invalidEmail);
      requestFocus(emailRef);
      return;
    }
    setFieldError(undefined);
    setStatus("sending");
    try {
      await requestPasswordReset(email);
      setStatus("sent");
    } catch (failure) {
      const appError = toAppError(failure);
      setStatus("editing");
      if (appError.kind === "validation") {
        setFieldError(appError.message);
        requestFocus(emailRef);
      } else {
        setError(appError.message);
      }
    }
  }

  function changeEmail(text: string) {
    setEmail(text);
    setFieldError(undefined);
  }

  return (
    <AuthSheet
      testID="screen-A5"
      gap={theme.space[5]}
      header={{ left: "back", accessibilityLabel: "Back to sign in", onPress: () => router.back() }}
    >
      <SheetIntro
        title="Reset your password"
        blurb="Enter the email you signed up with and we'll send you a link to choose a new password."
      />
      {status === "sent" ? (
        <Banner tone="info">{RESET_SENT}</Banner>
      ) : (
        <>
          <TextField
            ref={emailRef}
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={changeEmail}
            error={fieldError}
            readOnly={status === "sending"}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={submit}
          />
          {error ? (
            <Banner key={attempt} tone="error">
              {error}
            </Banner>
          ) : null}
          <Button label="Send reset link" loadingLabel="Sending…" loading={status === "sending"} onPress={submit} />
        </>
      )}
      <TextLink label="Back to sign in" onPress={() => router.back()} style={{ alignSelf: "flex-start" }} />
    </AuthSheet>
  );
}
