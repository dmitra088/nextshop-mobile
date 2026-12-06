import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { View, type TextInputInstance } from "react-native";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { AUTH_MESSAGES } from "@/data/auth/messages";
import { toAppError } from "@/data/errors";
import { CHECKOUT_STEPS, firstIncompleteStep, stepNumber } from "@/domain/checkout";
import { isCheckoutNext, safeNext } from "@/lib/next";
import { firstParam } from "@/lib/params";
import { useCheckout } from "@/store/checkout";
import { useSession } from "@/store/session";
import { useTheme } from "@/theme/use-theme";

import { AuthSheet } from "./auth-sheet";
import { looksLikeEmail, PASSWORD_REQUIRED } from "./form-rules";
import { LegalNote } from "./legal-note";
import { PromptLink } from "./prompt-link";
import { SheetIntro } from "./sheet-intro";
import { SocialSignIn, type SignInMethod, type SocialProvider } from "./social-sign-in";
import { TrackParcelNote } from "./track-parcel-note";
import { useFocusRequest } from "./use-focus-request";
import { useLeaveSignal } from "./use-leave-signal";
import { useSocialAvailability } from "./use-social-availability";

type FieldErrors = { email?: string; password?: string };

type Failure = { method: SignInMethod; message: string };

function introFor(gate: boolean, step: number) {
  if (!gate) return { title: "Sign in to NextShop", blurb: "Orders, addresses and returns in one place." };
  return {
    overline: `RETURNING TO CHECKOUT · STEP ${step} OF ${CHECKOUT_STEPS.length}`,
    title: "Sign in to check out",
    blurb: "Checkout needs an account so orders, addresses and returns stay attached to you.",
  };
}

export function SignInScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[] }>();
  const next = safeNext(firstParam(params.next), "/account");
  const gate = isCheckoutNext(next);
  const step = useCheckout((state) => stepNumber(firstIncompleteStep(state.draft)));
  const signInWithEmail = useSession((state) => state.signInWithEmail);
  const signInWithGoogle = useSession((state) => state.signInWithGoogle);
  const signInWithApple = useSession((state) => state.signInWithApple);
  const providers = useSocialAvailability();
  const [focusRequest, requestFocus] = useFocusRequest<"email" | "password">();
  const leaveSignal = useLeaveSignal();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<SignInMethod>();
  const [failure, setFailure] = useState<Failure>();
  const [attempt, setAttempt] = useState(0);
  const busy = pending !== undefined;

  function begin(method: SignInMethod) {
    setPending(method);
    setFailure(undefined);
    setAttempt((count) => count + 1);
  }

  function fail(method: SignInMethod, error: unknown) {
    const appError = toAppError(error);
    setPending(undefined);
    if (appError.kind === "cancelled") return;
    if (method === "email" && appError.kind === "validation") {
      setFieldErrors({ email: appError.message });
      requestFocus("email");
      return;
    }
    if (method === "email" && appError.kind === "invalid_credentials") {
      setPassword("");
      requestFocus("password");
    }
    setFailure({ method, message: appError.message });
  }

  async function continueWith(provider: SocialProvider) {
    if (busy) return;
    begin(provider);
    const options = { next, signal: leaveSignal() };
    try {
      await (provider === "apple" ? signInWithApple(options) : signInWithGoogle(options));
    } catch (error) {
      fail(provider, error);
    }
  }

  async function submit() {
    if (busy) return;
    const errors: FieldErrors = {
      email: looksLikeEmail(email) ? undefined : AUTH_MESSAGES.invalidEmail,
      password: password.length > 0 ? undefined : PASSWORD_REQUIRED,
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      setFailure(undefined);
      requestFocus(errors.email ? "email" : "password");
      return;
    }
    begin("email");
    try {
      await signInWithEmail(email, password, { next, signal: leaveSignal() });
    } catch (error) {
      fail("email", error);
    }
  }

  function changeEmail(text: string) {
    setEmail(text);
    setFieldErrors((errors) => ({ ...errors, email: undefined }));
  }

  function changePassword(text: string) {
    setPassword(text);
    setFieldErrors((errors) => ({ ...errors, password: undefined }));
  }

  function openForgotPassword() {
    const typed = email.trim();
    router.push({ pathname: "/forgot-password", params: typed ? { email: typed, next } : { next } });
  }

  return (
    <AuthSheet
      testID="screen-A1"
      gap={theme.space[4]}
      header={{
        left: "close",
        accessibilityLabel: gate ? "Close and return to cart" : "Close sign in",
        onPress: () => router.back(),
      }}
    >
      <SheetIntro {...introFor(gate, step)} />
      <SocialSignIn
        apple={providers.apple}
        google={providers.google}
        pending={pending}
        error={failure && failure.method !== "email" ? { message: failure.message, attempt } : undefined}
        onContinue={continueWith}
      />
      <View style={{ gap: theme.space[3] }}>
        <TextField
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={changeEmail}
          error={fieldErrors.email}
          readOnly={busy}
          focusRequest={focusRequest("email")}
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
          labelRight={
            <TextLink label="Forgot?" size={13} accessibilityLabel="Forgot password?" onPress={openForgotPassword} />
          }
          placeholder="Your password"
          secure
          value={password}
          onChangeText={changePassword}
          error={fieldErrors.password}
          readOnly={busy}
          focusRequest={focusRequest("password")}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={submit}
        />
        {failure?.method === "email" ? (
          <Banner key={attempt} tone="error">
            {failure.message}
          </Banner>
        ) : null}
        <Button
          label="Sign in"
          loadingLabel="Signing in…"
          loading={pending === "email"}
          disabled={busy && pending !== "email"}
          onPress={submit}
        />
      </View>
      <PromptLink
        prompt="New to NextShop?"
        label="Create an account"
        onPress={() => router.push({ pathname: "/register", params: { next } })}
      />
      <TrackParcelNote onTrack={() => router.dismissTo("/track")} />
      <LegalNote lead="By continuing" />
    </AuthSheet>
  );
}
