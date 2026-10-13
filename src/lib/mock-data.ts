import type { DashboardProfile } from "@/components/account/dashboard-view";
import type { AssessmentAnswers } from "./assessment";
import type { TreatmentProgress } from "./progress";

export const SCENARIO_IDS = [
  "healthy",
  "borderline_healthy",
  "borderline_mild",
  "mild",
  "mild_moderate",
  "moderate",
  "severe",
  "safety_flag",
] as const;

export type ScenarioId = (typeof SCENARIO_IDS)[number];

/** Fixtures for the internal QA console. Scores are computed with the production scoring. */
export const ASSESSMENT_SCENARIOS: Array<{ id: ScenarioId; answers: AssessmentAnswers }> = [
  {
    id: "healthy",
    answers: { age: "30-39", confidence: 5, firmness: 5, maintenance: 5, completion: 5, satisfaction: 5, conditions: [] },
  },
  {
    id: "borderline_healthy",
    answers: { age: "40-49", confidence: 4, firmness: 5, maintenance: 4, completion: 5, satisfaction: 4, conditions: [] },
  },
  {
    id: "borderline_mild",
    answers: { age: "40-49", confidence: 4, firmness: 4, maintenance: 5, completion: 4, satisfaction: 4, conditions: [] },
  },
  {
    id: "mild",
    answers: { age: "40-49", confidence: 4, firmness: 4, maintenance: 4, completion: 3, satisfaction: 4, conditions: [] },
  },
  {
    id: "mild_moderate",
    answers: { age: "50-59", confidence: 3, firmness: 3, maintenance: 3, completion: 3, satisfaction: 2, conditions: [] },
  },
  {
    id: "moderate",
    answers: { age: "50-59", confidence: 2, firmness: 2, maintenance: 2, completion: 2, satisfaction: 2, conditions: [] },
  },
  {
    id: "severe",
    answers: { age: "60+", confidence: 1, firmness: 1, maintenance: 2, completion: 1, satisfaction: 1, conditions: [] },
  },
  {
    id: "safety_flag",
    answers: { age: "60+", confidence: 2, firmness: 2, maintenance: 2, completion: 2, satisfaction: 2, conditions: ["nitrates"] },
  },
];

export const MOCK_PROFILES = {
  google: {
    fullName: "Michael Johnson",
    firstName: "Michael",
    email: "michael.johnson@gmail.com",
    phone: "+1 (512) 555-0187",
    imageUrl: "/mock/avatar-michael.svg",
    createdAt: Date.UTC(2026, 9, 10, 17),
    providers: ["google"],
    patientId: "user_2xq8mockGoogle01",
  },
  email: {
    fullName: null,
    firstName: null,
    email: "jane+clerk_test@example.com",
    phone: null,
    imageUrl: null,
    createdAt: Date.UTC(2026, 9, 12, 9),
    providers: ["email"],
    patientId: "user_2xq8mockEmail002",
  },
  apple: {
    fullName: "David Kim",
    firstName: "David",
    email: "dk.private@icloud.com",
    phone: null,
    imageUrl: null,
    createdAt: Date.UTC(2026, 8, 28, 22),
    providers: ["apple", "email"],
    patientId: "user_2xq8mockApple003",
  },
  spanish: {
    fullName: "Alejandro Ramírez",
    firstName: "Alejandro",
    email: "alejandro.ramirez@outlook.com",
    phone: "+1 (210) 555-0144",
    imageUrl: null,
    createdAt: Date.UTC(2026, 9, 1, 15),
    providers: ["facebook", "x"],
    patientId: "user_2xq8mockFacebook4",
  },
} satisfies Record<string, DashboardProfile>;

export type MockProfileId = keyof typeof MOCK_PROFILES;

export const PROGRESS_PRESETS = {
  default: ["complete", "in_progress", "not_started"],
  fresh: ["in_progress", "not_started", "not_started"],
  complete: ["complete", "complete", "complete"],
} satisfies Record<string, TreatmentProgress>;

export type ProgressPresetId = keyof typeof PROGRESS_PRESETS;
