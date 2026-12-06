import { fireEvent, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { size } from "@/theme/tokens";
import { renderWithTheme } from "@/test/render";

import { QuantityStepper } from "./quantity-stepper";

const NAME = "Studio Over-Ear Monitor";

describe("QuantityStepper", () => {
  it.each([
    [1, `Remove ${NAME}`],
    [3, `Decrease quantity of ${NAME}`],
    [3, `Increase quantity of ${NAME}`],
  ] as const)("gives the %d-quantity %s button real 44 dp bounds", async (qty, label) => {
    await renderWithTheme(<QuantityStepper qty={qty} name={NAME} onChange={jest.fn()} onRemove={jest.fn()} />);

    const button = screen.getByRole("button", { name: label });
    expect(StyleSheet.flatten(button.props.style)).toMatchObject({ width: size.hitTarget, height: size.hitTarget });
    expect(button.props.hitSlop).toBeUndefined();
  });

  it("draws its outline over the buttons without taking their touches", async () => {
    await renderWithTheme(<QuantityStepper qty={3} name={NAME} onChange={jest.fn()} onRemove={jest.fn()} />);

    const outline = screen.getByTestId("quantity-stepper-outline");
    expect(outline).toHaveStyle({ position: "absolute", pointerEvents: "none", borderWidth: 1 });
    expect(outline.parent?.children.at(-1)).toBe(outline);
  });

  it("turns the minus button into remove at the minimum", async () => {
    const onChange = jest.fn();
    const onRemove = jest.fn();
    await renderWithTheme(<QuantityStepper qty={1} name={NAME} onChange={onChange} onRemove={onRemove} />);

    expect(screen.queryByRole("button", { name: `Decrease quantity of ${NAME}` })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: `Remove ${NAME}` }));

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("steps the quantity down and up", async () => {
    const onChange = jest.fn();
    await renderWithTheme(<QuantityStepper qty={3} name={NAME} onChange={onChange} onRemove={jest.fn()} />);

    await fireEvent.press(screen.getByRole("button", { name: `Decrease quantity of ${NAME}` }));
    await fireEvent.press(screen.getByRole("button", { name: `Increase quantity of ${NAME}` }));

    expect(onChange.mock.calls).toEqual([[2], [4]]);
  });

  it("disables the plus button at the maximum", async () => {
    const onChange = jest.fn();
    await renderWithTheme(<QuantityStepper qty={10} name={NAME} onChange={onChange} onRemove={jest.fn()} />);

    const plus = screen.getByRole("button", { name: `Increase quantity of ${NAME}` });
    expect(plus).toBeDisabled();

    await fireEvent.press(plus);

    expect(onChange).not.toHaveBeenCalled();
  });
});
