import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { View, type TextInputInstance } from "react-native";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { AUTH_MESSAGES, MIN_PASSWORD_LENGTH } from "@/data/auth/messages";
import { toAppError } from "@/data/errors";
import { safeNext } from "@/lib/next";
import { firstParam } from "@/lib/params";
import { useSession } from "@/store/session";
import { useTheme } from "@/theme/use-theme";

import { AuthSheet } from "./auth-sheet";
import { looksLikeEmail } from "./form-rules";
import { LegalNote } from "./legal-note";
import { PromptLink } from "./prompt-link";
import { SheetIntro } from "./sheet-intro";
import { useLeaveSignal } from "./use-leave-signal";

export function RegisterScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[] }>();
  const next = safeNext(firstParam(params.next), "/account");
  const register = useSession((state) => state.register);
  const leaveSignal = useLeaveSignal();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  async function submit() {
    if (pending) return;
    setAttempt((count) => count + 1);
    if (!name.trim() || !looksLikeEmail(email) || password.length < MIN_PASSWORD_LENGTH) {
      setError(AUTH_MESSAGES.invalidRegistration);
      return;
    }
    setError(undefined);
    setPending(true);
    try {
      await register(name, email, password, { next, signal: leaveSignal() });
    } catch (failure) {
      setPending(false);
      setError(toAppError(failure).message);
    }
  }

  return (
    <AuthSheet
      testID="screen-A4"
      gap={theme.space[5]}
      header={{ left: "back", accessibilityLabel: "Back to sign in", onPress: () => router.back() }}
    >
      <SheetIntro title="Create an account" blurb="Track orders, start returns and keep a wishlist across devices." />
      <View style={{ gap: theme.space[3.5] }}>
        <TextField
          label="Full name"
          value={name}
          onChangeText={setName}
          readOnly={pending}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
        <TextField
          ref={emailRef}
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          readOnly={pending}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          placeholder="Choose a password"
          hint="At least 8 characters."
          secure
          value={password}
          onChangeText={setPassword}
          readOnly={pending}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules={`minlength: ${MIN_PASSWORD_LENGTH};`}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
      </View>
      {error ? (
        <Banner key={attempt} tone="error">
          {error}
        </Banner>
      ) : null}
      <Button label="Create account" loadingLabel="Creating account…" loading={pending} onPress={submit} />
      <PromptLink prompt="Already have an account?" label="Sign in" onPress={() => router.back()} />
      <LegalNote lead="By creating an account" align="left" />
    </AuthSheet>
  );
}
