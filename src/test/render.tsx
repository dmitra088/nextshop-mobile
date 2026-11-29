import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";
import type { ReactElement, ReactNode } from "react";

import type { Appearance } from "@/domain/types";
import { ThemeProvider } from "@/theme/theme-provider";

import { createTestQueryClient } from "./query";

type RenderWithThemeOptions = { appearance?: Appearance };

export function renderWithTheme(ui: ReactElement, { appearance = "light" }: RenderWithThemeOptions = {}) {
  function Wrapper({ children }: { children: ReactNode }) {
    return <ThemeProvider appearance={appearance}>{children}</ThemeProvider>;
  }
  return render(ui, { wrapper: Wrapper });
}

type RenderWithProvidersOptions = RenderWithThemeOptions & { client?: QueryClient };

export async function renderWithProviders(
  ui: ReactElement,
  { appearance = "light", client = createTestQueryClient() }: RenderWithProvidersOptions = {}
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <ThemeProvider appearance={appearance}>{children}</ThemeProvider>
      </QueryClientProvider>
    );
  }
  const result = await render(ui, { wrapper: Wrapper });
  return { ...result, client };
}
