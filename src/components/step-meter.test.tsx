import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithTheme } from "@/test/render";

import { StepMeter } from "./step-meter";

describe("StepMeter", () => {
  it("lets only completed steps go back", async () => {
    const onStepPress = jest.fn();
    await renderWithTheme(<StepMeter current={2} onStepPress={onStepPress} />);

    expect(screen.getAllByRole("button")).toHaveLength(1);

    await fireEvent.press(screen.getByRole("button", { name: "Back to Shipping" }));

    expect(onStepPress).toHaveBeenCalledWith(1);
    expect(screen.queryByRole("button", { name: /Payment/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Review/ })).toBeNull();
  });

  it("marks the current step as selected", async () => {
    await renderWithTheme(<StepMeter current={3} onStepPress={jest.fn()} />);

    expect(screen.getByLabelText("Review, step 3 of 3")).toBeSelected();
    expect(screen.getByRole("button", { name: "Back to Payment" })).toBeOnTheScreen();
  });

  it("unselects the step it leaves when checkout steps back", async () => {
    const { rerender } = await renderWithTheme(<StepMeter current={2} onStepPress={jest.fn()} />);

    await rerender(<StepMeter current={1} onStepPress={jest.fn()} />);

    const shipping = screen.getByLabelText("Shipping, step 1 of 3");
    const payment = screen.getByLabelText("Payment, step 2 of 3");
    const review = screen.getByLabelText("Review, step 3 of 3");
    expect(shipping).toBeSelected();
    expect(payment).not.toBeSelected();
    expect(shipping).toHaveProp("accessibilityState", { selected: true });
    expect(payment).toHaveProp("accessibilityState", { selected: false });
    expect(review).toHaveProp("accessibilityState", { selected: false });
  });

  it("has nothing pressable on the first step", async () => {
    await renderWithTheme(<StepMeter current={1} onStepPress={jest.fn()} />);

    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByLabelText("Shipping, step 1 of 3")).toBeSelected();
  });
});
