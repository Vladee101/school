import { describe, expect, it } from "vitest";
import { average, formatAverage, gradeDistribution, isGradeValue } from "./grades";

describe("isGradeValue", () => {
  it("допускает только целые 2..5", () => {
    for (const v of [2, 3, 4, 5]) expect(isGradeValue(v)).toBe(true);
    for (const v of [1, 6, 0, -3, 4.5, NaN]) expect(isGradeValue(v)).toBe(false);
  });
});

describe("average", () => {
  it("считает среднее арифметическое", () => {
    expect(average([5, 4, 3])).toBe(4);
    expect(average([5, 5, 4])).toBeCloseTo(4.67, 2);
  });

  it("пустой список — null", () => {
    expect(average([])).toBeNull();
  });
});

describe("formatAverage", () => {
  it("округляет до десятых с запятой", () => {
    expect(formatAverage(4.25)).toBe("4,3");
    expect(formatAverage(5)).toBe("5,0");
  });

  it("null показывает прочерк", () => {
    expect(formatAverage(null)).toBe("—");
  });
});

describe("gradeDistribution", () => {
  it("считает количество по каждому значению", () => {
    expect(gradeDistribution([5, 5, 4, 2])).toEqual({ 5: 2, 4: 1, 3: 0, 2: 1 });
  });

  it("пустой список — нули", () => {
    expect(gradeDistribution([])).toEqual({ 5: 0, 4: 0, 3: 0, 2: 0 });
  });
});
