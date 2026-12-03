import { fireEvent, screen, within } from "expo-router/testing-library";
import { TextInput } from "react-native";

import { renderApp, settle } from "@/test/router";

type SheetCode = "A1" | "A4" | "A5";

export const sheet = (code: SheetCode) => within(screen.getByTestId(`screen-${code}`));

const signInUrl = (next: string) => `/login?next=${encodeURIComponent(next)}`;

export async function openSignIn(next = "/saved") {
  return renderApp({ initialUrl: signInUrl(next) });
}

export async function typeInto(code: SheetCode, label: string, text: string) {
  await fireEvent.changeText(sheet(code).getByLabelText(label), text);
}

export async function press(code: SheetCode, role: "button" | "link", name: string) {
  await fireEvent.press(sheet(code).getByRole(role, { name }));
  await settle();
}

function propOf(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

function focusedInputLabels() {
  const focus: unknown = propOf(Reflect.get(TextInput, "prototype"), "focus");
  if (!jest.isMockFunction(focus)) throw new Error("TextInput.focus is not a Jest mock");
  return focus.mock.contexts.map((input: unknown) => propOf(propOf(input, "props"), "accessibilityLabel"));
}

export const lastFocusedInput = () => focusedInputLabels().at(-1);
