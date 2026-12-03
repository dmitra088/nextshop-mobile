import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { ScrollView } from "react-native";

import { NotFoundContent } from "@/features/shell/not-found-content";

export function StateScroll({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ flexGrow: 1 }}>
      {children}
    </ScrollView>
  );
}

export function NotFoundState() {
  const router = useRouter();
  return <NotFoundContent onSearch={() => router.push("/search")} />;
}
