import { View } from "react-native";

import { Banner } from "@/components/banner";
import { SocialButton } from "@/components/social-button";
import { TextDivider } from "@/components/text-divider";
import { useTheme } from "@/theme/use-theme";

export type SocialProvider = "apple" | "google";

export type SignInMethod = SocialProvider | "email";

type SocialSignInProps = {
  apple: boolean;
  google: boolean;
  pending?: SignInMethod;
  error?: { message: string; attempt: number };
  onContinue: (provider: SocialProvider) => void;
};

export function SocialSignIn({ apple, google, pending, error, onContinue }: SocialSignInProps) {
  const theme = useTheme();
  if (!apple && !google) return null;

  const loading = (provider: SocialProvider) => pending === provider;
  const blocked = (provider: SocialProvider) => pending !== undefined && pending !== provider;

  return (
    <>
      <View style={{ gap: theme.space[2.5] }}>
        {apple ? (
          <SocialButton
            provider="apple"
            testID="apple-sign-in"
            loading={loading("apple")}
            disabled={blocked("apple")}
            onPress={() => onContinue("apple")}
          />
        ) : null}
        {google ? (
          <SocialButton
            provider="google"
            loading={loading("google")}
            disabled={blocked("google")}
            onPress={() => onContinue("google")}
          />
        ) : null}
        {error ? (
          <Banner key={error.attempt} tone="error">
            {error.message}
          </Banner>
        ) : null}
      </View>
      <TextDivider label="OR USE EMAIL" />
    </>
  );
}
