import { useRouter } from "expo-router";
import { ScrollView } from "react-native";

import { Screen } from "@/components/screen";

import { NotFoundContent } from "./not-found-content";

export function NotFoundScreen() {
  const router = useRouter();

  return (
    <Screen edges={["top", "bottom"]} testID="screen-not-found">
      <ScrollView>
        <NotFoundContent onSearch={() => router.replace("/search")} />
      </ScrollView>
    </Screen>
  );
}
