import { selectIsSignedIn, useSession } from "@/store/session";

import { SignedInAccount } from "./signed-in-account";
import { SignedOutAccount } from "./signed-out-account";

export function AccountScreen() {
  const isSignedIn = useSession(selectIsSignedIn);
  return isSignedIn ? <SignedInAccount /> : <SignedOutAccount />;
}
