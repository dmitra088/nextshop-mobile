import { screen, within } from "expo-router/testing-library";

import { useCheckout } from "@/store/checkout";
import { renderApp, resetApp, settle, signInLocally, visibleScreen } from "@/test/router";

import { ADDRESSES_INTRO } from "./addresses-screen";

const HOME = "Priya Nair, 41 Residency Rd, Bengaluru 560025, +91 98450 01234";

const OFFICE = {
  name: "Priya Nair",
  line1: "7 Lavelle Rd",
  city: "Bengaluru",
  postcode: "560001",
  phone: "+91 98450 01234",
};

async function openAddresses() {
  signInLocally();
  await renderApp({ initialUrl: "/account/addresses" });
  await settle();
  return within(visibleScreen("addresses"));
}

const cardLabels = (addresses: ReturnType<typeof within>) =>
  addresses.getAllByLabelText(/Priya Nair/).map((card) => card.props.accessibilityLabel);

describe("Addresses", () => {
  beforeEach(resetApp);

  it("lists the addresses shipped to, once each, with the most recent marked", async () => {
    const addresses = await openAddresses();

    expect(addresses.getByText(ADDRESSES_INTRO)).toBeOnTheScreen();
    expect(addresses.getByText("Addresses you've shipped to. Add a new one during checkout.")).toBeOnTheScreen();
    expect(cardLabels(addresses)).toEqual([`Most recent, ${HOME}`]);
    expect(addresses.getByText("Most recent")).toBeOnTheScreen();
    expect(addresses.getByText("41 Residency Rd\nBengaluru 560025\n+91 98450 01234")).toBeOnTheScreen();
    expect(screen).toHavePathname("/account/addresses");
  });

  it("puts the address from an unfinished checkout first", async () => {
    useCheckout.setState({ draft: { address: OFFICE } });

    const addresses = await openAddresses();

    expect(cardLabels(addresses)).toEqual([
      "Most recent, Priya Nair, 7 Lavelle Rd, Bengaluru 560001, +91 98450 01234",
      HOME,
    ]);
  });
});
