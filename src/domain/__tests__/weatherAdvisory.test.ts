import { describe, expect, it } from "vitest";
import {
  evaluateHarvestDayAdvisory,
  evaluateHourlySpraySlot,
  evaluateSprayAdvisory,
  parseBangkokIsoMs,
} from "../weatherAdvisory";

describe("Thai weather spraying & harvesting advisory", () => {
  it("advises avoiding spray when rain risk is high", () => {
    const res = evaluateSprayAdvisory([
      { time: "2026-12-07T08:00", precipitationProb: 75, precipitationMm: 3.2, windSpeedKmh: 8, temperatureC: 29 },
    ]);
    expect(res.level).toBe("avoid");
  });

  it("warns caution on high wind speed", () => {
    const res = evaluateSprayAdvisory([
      { time: "2026-12-07T08:00", precipitationProb: 10, precipitationMm: 0, windSpeedKmh: 19, temperatureC: 31 },
    ]);
    expect(res.level).toBe("caution");
  });

  it("approves calm dry weather for spraying and harvesting", () => {
    const spray = evaluateSprayAdvisory([
      { time: "2026-12-07T08:00", precipitationProb: 10, precipitationMm: 0, windSpeedKmh: 7, temperatureC: 28 },
    ]);
    expect(spray.level).toBe("good");

    const harvest = evaluateHarvestDayAdvisory({
      date: "2026-12-07",
      weatherCode: 1,
      tempMaxC: 32,
      tempMinC: 22,
      precipitationSumMm: 0,
      precipitationProbMax: 15,
      windSpeedMaxKmh: 9,
    });
    expect(harvest.level).toBe("good");
  });

  it("parses Open-Meteo Bangkok timestamps with +07:00 offset explicitly", () => {
    expect(parseBangkokIsoMs("2026-12-09T10:00")).toBe(
      parseBangkokIsoMs("2026-12-09T10:00+07:00")
    );
    expect(parseBangkokIsoMs("2026-12-09T10:00")).toBe(
      parseBangkokIsoMs("2026-12-09T03:00:00Z")
    );
  });

  it("evaluates individual hourly spray slots cleanly", () => {
    expect(
      evaluateHourlySpraySlot({
        time: "2026-12-09T12:00",
        precipitationProb: 65,
        precipitationMm: 0.4,
        windSpeedKmh: 8,
        temperatureC: 30,
      })
    ).toBe("avoid");
    expect(
      evaluateHourlySpraySlot({
        time: "2026-12-09T13:00",
        precipitationProb: 20,
        precipitationMm: 1.8,
        windSpeedKmh: 6,
        temperatureC: 29,
      })
    ).toBe("avoid");
    expect(
      evaluateHourlySpraySlot({
        time: "2026-12-09T14:00",
        precipitationProb: 10,
        precipitationMm: 0,
        windSpeedKmh: 18,
        temperatureC: 31,
      })
    ).toBe("caution");
    expect(
      evaluateHourlySpraySlot({
        time: "2026-12-09T15:00",
        precipitationProb: 15,
        precipitationMm: 0,
        windSpeedKmh: 7,
        temperatureC: 30,
      })
    ).toBe("good");
  });
});
