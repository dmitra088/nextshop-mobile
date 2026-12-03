import AsyncStorage from "@react-native-async-storage/async-storage";
import { screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { useDepartments } from "@/data/queries/catalog";
import { sessionToken, useSession } from "@/store/session";
import { renderWithProviders } from "@/test/render";
import { PRIYA, renderApp, resetApp, signInWithMockAuth, visibleScreen } from "@/test/router";

function DepartmentNames() {
  const { data } = useDepartments();
  return <Text>{data ? data.map((department) => department.name).join(", ") : "Loading"}</Text>;
}

describe("test helpers", () => {
  afterEach(async () => {
    await useSession.getState().signOut();
    await AsyncStorage.clear();
  });

  it("renders with the theme and a query client on the mock data source", async () => {
    const { client } = await renderWithProviders(<DepartmentNames />);

    expect(await screen.findByText(/^Electronics, Home, Apparel/)).toBeOnTheScreen();
    expect(client.getQueryData(["catalog", "departments"])).toHaveLength(12);
  });

  it("signs in through the mock auth source with a real session token", async () => {
    await signInWithMockAuth();

    expect(useSession.getState()).toMatchObject({
      status: "signedIn",
      user: { email: PRIYA.email, name: "Priya Nair", firstName: "Priya" },
    });
    expect(sessionToken()).toMatch(/^mock\./);
  });

  it("starts the app signed in after a mock sign-in", async () => {
    await resetApp();
    await signInWithMockAuth();

    await renderApp({ initialUrl: "/account" });

    expect(visibleScreen("E1")).toBeOnTheScreen();
  });

  it("gives each test time for the first full-app render, in the global Jest config", () => {
    const config = jest.requireActual<{ testTimeout?: number; projects: object[] }>("../../jest.config");

    expect(config.testTimeout).toBeGreaterThanOrEqual(30_000);
    expect(config.projects.every((project) => !("testTimeout" in project))).toBe(true);
  });

  it("leaves no session behind for the next test after resetApp", async () => {
    await signInWithMockAuth();

    await resetApp();

    expect(useSession.getState().status).toBe("unknown");
    expect(sessionToken()).toBeUndefined();
  });
});
