import { fireEvent, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { Platform, StyleSheet, type TextInputInstance } from "react-native";

import { palette, size } from "@/theme/tokens";
import { focusedInputLabels } from "@/test/focus";
import { renderWithTheme } from "@/test/render";

import { TextField } from "./text-field";

const androidIt = Platform.OS === "android" ? it : it.skip;
const iosIt = Platform.OS === "ios" ? it : it.skip;

describe("TextField", () => {
  it("labels the input and forwards text changes", async () => {
    const onChangeText = jest.fn();
    await renderWithTheme(<TextField label="Email" placeholder="you@example.com" onChangeText={onChangeText} />);

    const input = screen.getByLabelText("Email");
    await fireEvent.changeText(input, "priya@example.com");

    expect(onChangeText).toHaveBeenCalledWith("priya@example.com");
    expect(screen.getByPlaceholderText("you@example.com")).toBeOnTheScreen();
  });

  it("toggles a secure field between hidden and shown", async () => {
    await renderWithTheme(<TextField label="Password" secure />);

    expect(screen.getByLabelText("Password")).toHaveProp("secureTextEntry", true);

    await fireEvent.press(screen.getByRole("button", { name: "Show password" }));

    expect(screen.getByLabelText("Password")).toHaveProp("secureTextEntry", false);
    expect(screen.getByRole("button", { name: "Hide password" })).toBeOnTheScreen();
    expect(screen.getByText("Hide")).toBeOnTheScreen();
  });

  it("lets the input and its Show button grow with larger text instead of clipping it", async () => {
    await renderWithTheme(<TextField label="Password" secure />);

    const input = screen.getByLabelText("Password");
    expect(input).toHaveStyle({ minHeight: size.control });
    expect(StyleSheet.flatten(input.props.style).height).toBeUndefined();
    expect(screen.getByRole("button", { name: "Show password" })).toHaveStyle({ top: 0, bottom: 0 });
  });

  it("shows the error message and reads it as the hint", async () => {
    await renderWithTheme(<TextField label="Email" error="Enter an email like name@example.com." />);

    expect(screen.getByText("Enter an email like name@example.com.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Email")).toHaveProp("accessibilityHint", "Enter an email like name@example.com.");
  });

  it("shows the hint when there is no error", async () => {
    await renderWithTheme(<TextField label="Password" hint="At least 8 characters." secure />);

    expect(screen.getByText("At least 8 characters.")).toBeOnTheScreen();
  });

  it("names what the show and hide button reveals", async () => {
    await renderWithTheme(<TextField label="CVC" secure secureName="security code" />);

    await fireEvent.press(screen.getByRole("button", { name: "Show security code" }));

    expect(screen.getByRole("button", { name: "Hide security code" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /password/ })).toBeNull();
  });

  androidIt(
    "takes a requested focus as a new input when it stops being read-only, even before its blur arrives",
    async () => {
      const { rerender } = await renderWithTheme(<TextField label="Password" secure />);
      await fireEvent(screen.getByLabelText("Password"), "focus");
      await rerender(<TextField label="Password" secure readOnly />);
      const readOnlyInput = screen.getByLabelText("Password");

      await rerender(<TextField label="Password" secure focusRequest={1} />);

      const input = screen.getByLabelText("Password");
      expect(input).not.toBe(readOnlyInput);
      expect(input).toHaveProp("editable", true);
      expect(input).toHaveProp("autoFocus", true);
    }
  );

  androidIt("waits until a read-only field is editable before it takes a focus request made meanwhile", async () => {
    const { rerender } = await renderWithTheme(<TextField label="Password" secure readOnly />);
    const readOnlyInput = screen.getByLabelText("Password");

    await rerender(<TextField label="Password" secure readOnly focusRequest={1} />);
    expect(screen.getByLabelText("Password")).toBe(readOnlyInput);

    await rerender(<TextField label="Password" secure focusRequest={1} />);

    const input = screen.getByLabelText("Password");
    expect(input).not.toBe(readOnlyInput);
    expect(input).toHaveProp("editable", true);
    expect(input).toHaveProp("autoFocus", true);
  });

  androidIt("takes focus again only for a new request", async () => {
    const { rerender } = await renderWithTheme(<TextField label="Email" focusRequest={1} />);
    const first = screen.getByLabelText("Email");

    await rerender(<TextField label="Email" />);
    expect(screen.getByLabelText("Email")).toBe(first);

    await rerender(<TextField label="Email" focusRequest={2} />);
    expect(screen.getByLabelText("Email")).not.toBe(first);
    expect(screen.getByLabelText("Email")).toHaveProp("autoFocus", true);
  });

  androidIt("keeps an input that already has focus when focus is requested", async () => {
    const { rerender } = await renderWithTheme(<TextField label="Email" />);
    const input = screen.getByLabelText("Email");
    await fireEvent(input, "focus");

    await rerender(<TextField label="Email" focusRequest={1} />);

    expect(screen.getByLabelText("Email")).toBe(input);
    expect(input).not.toHaveProp("autoFocus", true);
  });

  iosIt(
    "focuses the same input once it stops being read-only, so iOS never sees a password field disappear",
    async () => {
      const { rerender } = await renderWithTheme(<TextField label="Password" secure readOnly />);
      const input = screen.getByLabelText("Password");

      await rerender(<TextField label="Password" secure readOnly focusRequest={1} />);
      expect(focusedInputLabels()).toEqual([]);

      await rerender(<TextField label="Password" secure focusRequest={1} />);

      expect(screen.getByLabelText("Password")).toBe(input);
      expect(input).not.toHaveProp("autoFocus", true);
      expect(focusedInputLabels()).toEqual(["Password"]);
    }
  );

  iosIt("focuses again only for a new request", async () => {
    const { rerender } = await renderWithTheme(<TextField label="Email" focusRequest={1} />);
    await rerender(<TextField label="Email" />);
    expect(focusedInputLabels()).toEqual([]);

    await rerender(<TextField label="Email" focusRequest={2} />);
    await rerender(<TextField label="Email" focusRequest={2} hint="We'll send a link." />);

    expect(focusedInputLabels()).toEqual(["Email"]);
  });

  it("hands the input to object and callback refs", async () => {
    const objectRef = createRef<TextInputInstance>();
    const callbackInputs: (TextInputInstance | null)[] = [];
    await renderWithTheme(
      <>
        <TextField label="Email" ref={objectRef} />
        <TextField
          label="Name"
          ref={(input) => {
            callbackInputs.push(input);
          }}
        />
      </>
    );

    objectRef.current?.focus();
    callbackInputs.at(-1)?.focus();

    expect(focusedInputLabels()).toEqual(["Email", "Name"]);
  });

  it("runs a callback ref's cleanup when the input goes away", async () => {
    const attached: (TextInputInstance | null)[] = [];
    const cleanup = jest.fn();
    const { unmount } = await renderWithTheme(
      <TextField
        label="Email"
        ref={(input) => {
          attached.push(input);
          return cleanup;
        }}
      />
    );

    await unmount();

    expect(attached).not.toContain(null);
    expect(cleanup).toHaveBeenCalledTimes(attached.length);
  });

  it("is not editable while read-only", async () => {
    await renderWithTheme(<TextField label="Email" readOnly />);

    expect(screen.getByLabelText("Email")).toHaveProp("editable", false);
  });

  it("looks read-only on the canvas with muted text", async () => {
    await renderWithTheme(
      <>
        <TextField label="Email" value="priya@example.com" readOnly />
        <TextField label="Name" value="Priya Nair" />
      </>
    );

    expect(screen.getByLabelText("Email")).toHaveStyle({
      backgroundColor: palette.light.canvas,
      color: palette.light.muted,
    });
    expect(screen.getByLabelText("Name")).toHaveStyle({
      backgroundColor: palette.light.card,
      color: palette.light.ink,
    });
  });
});
