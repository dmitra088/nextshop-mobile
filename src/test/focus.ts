import { Platform, TextInput } from "react-native";

function propOf(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

export function focusedInputLabels() {
  const focus: unknown = propOf(Reflect.get(TextInput, "prototype"), "focus");
  if (!jest.isMockFunction(focus)) throw new Error("TextInput.focus is not a Jest mock");
  return focus.mock.contexts.map((input: unknown) => propOf(propOf(input, "props"), "accessibilityLabel"));
}

export const lastFocusedInput = () => focusedInputLabels().at(-1);

export function expectFocusRequested(input: unknown) {
  if (Platform.OS === "android") {
    expect(input).toHaveProp("autoFocus", true);
  } else {
    expect(lastFocusedInput()).toBe(propOf(propOf(input, "props"), "accessibilityLabel"));
  }
}
