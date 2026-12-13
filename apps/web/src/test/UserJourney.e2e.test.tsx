import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as hooks from "../api/hooks";
import { App } from "../App";
import summaryFixture from "../../public/data/summary.json";
import timeseriesFixture from "../../public/data/timeseries.json";
import magnitudeFixture from "../../public/data/distributions/magnitude.json";
import altitudeFixture from "../../public/data/distributions/altitude.json";
import velocityFixture from "../../public/data/distributions/velocity.json";
import durationFixture from "../../public/data/distributions/duration.json";
import densityFixture from "../../public/data/density/velocity_altitude.json";
import scatterFixture from "../../public/data/scatter/sample.json";
import fireballsFixture from "../../public/data/catalogs/fireballs.json";
import showersFixture from "../../public/data/distributions/showers.json";

vi.mock("../components/charts/EChartBase", () => ({
  EChartBase: () => <div data-testid="chart" aria-hidden="true" />,
}));

const fireball = fireballsFixture[0];
const eventFixture = {
  ...fireball,
  radiant_ra_deg: 112.4,
  radiant_dec_deg: 32.5,
  peri_deg: 324.5,
  node_deg: 261.2,
  q_au: 0.141,
  is_fireball: true,
  is_hyperbolic: false,
};
const showerFixture = Object.fromEntries(
  ["GEM", "PER", "ORI", "..."].map((code) => [code, (showersFixture as Record<string, unknown>)[code]]),
);

describe("complete visitor journey", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    vi.spyOn(hooks, "useSummary").mockReturnValue({ data: summaryFixture as never, loading: false, error: null });
    vi.spyOn(hooks, "useTimeseries").mockReturnValue({ data: { daily: timeseriesFixture.daily.slice(0, 3), monthly: timeseriesFixture.monthly.slice(0, 3), yearly: timeseriesFixture.yearly } as never, loading: false, error: null });
    vi.spyOn(hooks, "useMagnitudeDistribution").mockReturnValue({ data: magnitudeFixture as never, loading: false, error: null });
    vi.spyOn(hooks, "useAltitudeDistribution").mockReturnValue({ data: altitudeFixture as never, loading: false, error: null });
    vi.spyOn(hooks, "useVelocityDistribution").mockReturnValue({ data: velocityFixture as never, loading: false, error: null });
    vi.spyOn(hooks, "useDurationDistribution").mockReturnValue({ data: durationFixture as never, loading: false, error: null });
    vi.spyOn(hooks, "useDensity").mockReturnValue({ data: densityFixture as never, loading: false, error: null });
    vi.spyOn(hooks, "useScatterSample").mockReturnValue({ data: { ...scatterFixture, sample_points: scatterFixture.sample_points.slice(0, 12) } as never, loading: false, error: null });
    vi.spyOn(hooks, "useFireballs").mockReturnValue({ data: fireballsFixture.slice(0, 6) as never, loading: false, error: null });
    vi.spyOn(hooks, "useBrightest").mockReturnValue({ data: fireballsFixture.slice(0, 3) as never, loading: false, error: null });
    vi.spyOn(hooks, "useUnusual").mockReturnValue({ data: [] as never, loading: false, error: null });
    vi.spyOn(hooks, "useShowerDistributions").mockReturnValue({ data: showerFixture as never, loading: false, error: null });
    vi.spyOn(hooks, "useEventDetail").mockReturnValue({ data: eventFixture as never, loading: false, error: null });
  });

  afterEach(() => vi.restoreAllMocks());

  it("browses, filters, explores, opens an event, and compares shower populations", async () => {
    render(<App />);

    expect(await screen.findByRole("heading", { name: /Millions of meteors/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: /Browse .* Fireball Candidates/i }));
    expect(await screen.findByRole("heading", { name: "Brightest Meteor Catalog" })).toBeInTheDocument();
    const brightnessSelect = screen.getByText("Brightness Threshold (≤ Mag)").parentElement?.querySelector("select");
    expect(brightnessSelect).not.toBeNull();
    fireEvent.change(brightnessSelect!, { target: { value: "-8" } });
    const eventId = fireball.id;
    expect(await screen.findByText(eventId)).toBeInTheDocument();
    const eventRow = screen.getByText(eventId).closest("tr");
    expect(eventRow).not.toBeNull();
    fireEvent.click(within(eventRow!).getByTitle("Open Quick View"));
    const quickView = screen.getByRole("dialog");
    fireEvent.click(within(quickView).getByRole("link", { name: /Inspect Full Event Profile/i }));
    expect(await screen.findByRole("heading", { name: eventId })).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("link", { name: /Explore Data/i })[0]);
    expect(await screen.findByRole("heading", { name: "Observational Data Explorer" })).toBeInTheDocument();
    const showerSelect = screen.getByText("Shower:").parentElement?.querySelector("select");
    expect(showerSelect).not.toBeNull();
    fireEvent.change(showerSelect!, { target: { value: "GEM" } });
    expect(screen.getByText("Geminids (GEM)")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("link", { name: /Shower Comparison/i })[0]);
    expect(await screen.findByRole("heading", { name: "Meteor Shower Comparison" })).toBeInTheDocument();
    expect(screen.getByText("Comparing:")).toBeInTheDocument();
    expect(screen.getByText("GEM")).toBeInTheDocument();
    expect(screen.getByText("PER")).toBeInTheDocument();
    expect(screen.getAllByTestId("chart").length).toBeGreaterThan(0);
  });
});
