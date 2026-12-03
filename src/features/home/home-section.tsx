import type { ReactNode } from "react";
import { View } from "react-native";

import { ErrorState } from "@/components/error-state";
import { SectionHeader } from "@/components/section-header";
import type { AppError } from "@/data/errors";
import { useTheme } from "@/theme/use-theme";

export type SectionQuery<T> = {
  data: T | undefined;
  isError: boolean;
  error: AppError | null;
  isRefetching: boolean;
  refetch: () => unknown;
};

type SectionAction = { label: string; accessibilityLabel: string; onPress: () => void };

type HomeSectionProps<T> = {
  title: string;
  action?: SectionAction;
  query: SectionQuery<T>;
  placeholder: ReactNode;
  children: (data: T) => ReactNode;
  testID?: string;
};

export function HomeSection<T>({ title, action, query, placeholder, children, testID }: HomeSectionProps<T>) {
  const theme = useTheme();
  const body =
    query.data !== undefined ? (
      children(query.data)
    ) : query.isError ? (
      <ErrorState
        message={query.error?.message}
        retrying={query.isRefetching}
        onRetry={() => query.refetch()}
        style={{ paddingVertical: theme.space[4] }}
      />
    ) : (
      placeholder
    );

  return (
    <View testID={testID}>
      <SectionHeader
        title={title}
        actionLabel={action?.label}
        actionAccessibilityLabel={action?.accessibilityLabel}
        onAction={action?.onPress}
        style={{ marginTop: theme.space[3], marginHorizontal: theme.size.screenX, marginBottom: theme.space[1] }}
      />
      {body}
    </View>
  );
}
