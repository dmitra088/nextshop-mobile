import { useRouter, useScrollToTop } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import CircleHelp from "lucide-react-native/icons/circle-help";
import Package from "lucide-react-native/icons/package";
import { useRef } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";

import { LargeTitle } from "@/components/large-title";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { webPage, WEB_PAGES } from "@/data/config";
import { useRequireAccount } from "@/hooks/use-require-account";
import { useTheme } from "@/theme/use-theme";

import { AppearanceRow } from "./appearance-row";
import { AccountBenefits } from "./signed-out/account-benefits";
import { appVersionLabel, installedAppVersion } from "./signed-out/app-version";

function openHelpCentre() {
  WebBrowser.openBrowserAsync(webPage(WEB_PAGES.help)).catch(() => undefined);
}

export function SignedOutAccount() {
  const theme = useTheme();
  const router = useRouter();
  const requireAccount = useRequireAccount();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  return (
    <Screen testID="screen-B5">
      <LargeTitle title="Account" />
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: theme.space[6] }}>
        <AccountBenefits
          onSignIn={() => requireAccount("/account")}
          onCreateAccount={() =>
            router.push({ pathname: "/register", params: { next: "/account" } }, { withAnchor: true })
          }
        />
        <View style={{ marginTop: theme.space[5], borderTopWidth: 1, borderTopColor: theme.c.line1 }}>
          <ListRow
            icon={Package}
            title="Track an order"
            note="Guest tracking, no sign-in needed"
            onPress={() => router.push("/track")}
          />
          <ListRow
            icon={CircleHelp}
            title="Help centre"
            note="Delivery, returns and payments"
            accessibilityHint="Opens the help pages in a browser"
            onPress={openHelpCentre}
          />
          <AppearanceRow />
        </View>
        <Text
          variant="caption"
          font="mono"
          color="subtle"
          style={{ marginTop: theme.space[4], marginHorizontal: theme.size.screenX }}
        >
          {appVersionLabel(installedAppVersion())}
        </Text>
      </ScrollView>
    </Screen>
  );
}
