/**
 * Questionnaire model and scoring, shared by the Next.js app and Convex functions.
 * Keep this module dependency-free (no path aliases): Convex bundles it via a relative import.
 *
 * Scoring follows the 5-item Sexual Health Inventory for Men (SHIM / IIEF-5), each item 1–5,
 * total 5–25. A total of 22+ is the conventional "no erectile dysfunction" band.
 */

export const AGE_RANGES = ["18-29", "30-39", "40-49", "50-59", "60+"] as const;
export type AgeRange = (typeof AGE_RANGES)[number];

export const SHIM_ITEMS = ["confidence", "firmness", "maintenance", "completion", "satisfaction"] as const;
export type ShimItem = (typeof SHIM_ITEMS)[number];

export const SHIM_VALUES = [1, 2, 3, 4, 5] as const;
export type ShimValue = (typeof SHIM_VALUES)[number];

/** Answer scale used to label each SHIM item's 1–5 options. */
export const SHIM_SCALES: Record<ShimItem, "confidence" | "frequency" | "difficulty"> = {
  confidence: "confidence",
  firmness: "frequency",
  maintenance: "frequency",
  completion: "difficulty",
  satisfaction: "frequency",
};

/** Conditions that make PDE5 inhibitors potentially unsafe; flagged for physician review. */
export const HEALTH_CONDITIONS = ["nitrates", "cardiac", "hypotension"] as const;
export type HealthCondition = (typeof HEALTH_CONDITIONS)[number];

export type AssessmentAnswers = { age: AgeRange; conditions: HealthCondition[] } & Record<ShimItem, ShimValue>;

export const QUESTION_STEPS = ["age", ...SHIM_ITEMS, "conditions"] as const;
export type QuestionStep = (typeof QUESTION_STEPS)[number];

export const SEVERITIES = ["none", "mild", "mild_moderate", "moderate", "severe"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const SCORE_MIN = 5;
export const SCORE_MAX = 25;
export const NO_ED_MIN_SCORE = 22;

/** Score bands from most to least severe, used for labels and the result gauge. */
export const SEVERITY_BANDS: ReadonlyArray<{ severity: Severity; min: number; max: number }> = [
  { severity: "severe", min: 5, max: 7 },
  { severity: "moderate", min: 8, max: 11 },
  { severity: "mild_moderate", min: 12, max: 16 },
  { severity: "mild", min: 17, max: 21 },
  { severity: "none", min: 22, max: 25 },
];

export type AssessmentResult = {
  score: number;
  severity: Severity;
  /** False when the score is in the healthy band: the user doesn't need the service. */
  needsTreatment: boolean;
  safetyFlags: HealthCondition[];
};

export function severityForScore(score: number): Severity {
  const band = SEVERITY_BANDS.find((b) => score >= b.min && score <= b.max);
  return band ? band.severity : score > SCORE_MAX ? "none" : "severe";
}

export function scoreAssessment(answers: AssessmentAnswers): AssessmentResult {
  const score = SHIM_ITEMS.reduce((sum, item) => sum + answers[item], 0);
  const severity = severityForScore(score);
  return {
    score,
    severity,
    needsTreatment: severity !== "none",
    safetyFlags: HEALTH_CONDITIONS.filter((c) => answers.conditions.includes(c)),
  };
}

export function isShimValue(value: unknown): value is ShimValue {
  return typeof value === "number" && (SHIM_VALUES as readonly number[]).includes(value);
}

export function isCompleteAnswers(input: Partial<AssessmentAnswers>): input is AssessmentAnswers {
  return (
    typeof input.age === "string" &&
    (AGE_RANGES as readonly string[]).includes(input.age) &&
    SHIM_ITEMS.every((item) => isShimValue(input[item])) &&
    Array.isArray(input.conditions) &&
    input.conditions.every((c) => (HEALTH_CONDITIONS as readonly string[]).includes(c))
  );
}
