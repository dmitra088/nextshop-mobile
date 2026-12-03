import { Alert } from "react-native";

import { toAppError } from "@/data/errors";
import { useSession } from "@/store/session";

export const SIGN_OUT_TITLE = "Sign out?";

export const SIGN_OUT_MESSAGE = "Signing out also clears checkout progress on this device.";

export function useConfirmSignOut() {
  const signOut = useSession((state) => state.signOut);

  const signOutNow = () => {
    signOut().catch((error: unknown) => Alert.alert(toAppError(error).message));
  };

  return () =>
    Alert.alert(
      SIGN_OUT_TITLE,
      SIGN_OUT_MESSAGE,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign out", style: "destructive", onPress: signOutNow },
      ],
      { cancelable: true }
    );
}
