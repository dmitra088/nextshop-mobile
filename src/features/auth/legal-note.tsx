import * as WebBrowser from "expo-web-browser";

import { Text } from "@/components/text";
import { TextLink } from "@/components/text-link";
import { WEB_PAGES, webPage } from "@/data/config";

function openWebPage(path: string) {
  WebBrowser.openBrowserAsync(webPage(path)).catch(() => undefined);
}

type LegalNoteProps = { lead: "By continuing" | "By creating an account"; align?: "center" | "left" };

export function LegalNote({ lead, align = "center" }: LegalNoteProps) {
  return (
    <Text variant="caption" color="subtle" style={{ textAlign: align }}>
      {`${lead} you agree to the `}
      <TextLink inline label="Terms" color="subtle" weight="regular" onPress={() => openWebPage(WEB_PAGES.terms)} />
      {" and "}
      <TextLink
        inline
        label="Privacy Policy"
        color="subtle"
        weight="regular"
        onPress={() => openWebPage(WEB_PAGES.privacy)}
      />
      .
    </Text>
  );
}
