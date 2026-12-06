import * as WebBrowser from "expo-web-browser";

import { LinkedText } from "@/components/text-link";
import { WEB_PAGES, webPage } from "@/data/config";

function openWebPage(path: string) {
  WebBrowser.openBrowserAsync(webPage(path)).catch(() => undefined);
}

type LegalNoteProps = { lead: "By continuing" | "By creating an account"; align?: "center" | "left" };

export function LegalNote({ lead, align = "center" }: LegalNoteProps) {
  return (
    <LinkedText
      variant="caption"
      color="subtle"
      linkColor="subtle"
      linkWeight="regular"
      align={align}
      parts={[
        `${lead} you agree to the `,
        { link: "Terms", onPress: () => openWebPage(WEB_PAGES.terms) },
        " and ",
        { link: "Privacy Policy", onPress: () => openWebPage(WEB_PAGES.privacy) },
        ".",
      ]}
    />
  );
}
