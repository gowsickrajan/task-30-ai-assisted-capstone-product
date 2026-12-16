import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import App from "../App";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    getHealth: vi.fn(),
    getPresets: vi.fn(),
    getSettings: vi.fn(),
    listProjects: vi.fn(),
    getProject: vi.fn(),
    createProject: vi.fn(),
    updateSettings: vi.fn(),
  },
}));

const MOCK_PROJECT = {
  id: 1,
  title: "MedPulse Telehealth Booking",
  client_name: "MedPulse Care",
  domain: "HealthTech",
  status: "analyzed",
  target_timeline_weeks: 8,
  team_size: 3,
  hourly_rate: 95,
  contingency_pct: 15,
  readiness_score: 74,
  total_estimated_hours: 120,
  analysis_engine: "heuristic",
  requirements_count: 6,
  risks_count: 3,
  high_risks_count: 2,
  unanswered_questions_count: 3,
  estimation: {
    base_hours: 120,
    contingency_hours: 18,
    total_hours: 138,
    estimated_cost: 13110,
    projected_weeks: 1.4,
    target_timeline_weeks: 8,
    is_timeline_feasible: true,
    schedule_variance_weeks: -6.6,
    recommended_team_size: 1,
  },
  created_at: "2026-12-15T10:00:00Z",
  updated_at: "2026-12-15T10:00:00Z",
};

describe("ScopeGuard AI Frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getHealth.mockResolvedValue({ status: "healthy", database_connected: true });
    api.getPresets.mockResolvedValue([
      {
        id: "demo-1",
        title: "Demo SaaS App",
        client_name: "Acme",
        domain: "SaaS",
        target_timeline_weeks: 6,
        team_size: 2,
        raw_brief: "Build a SaaS dashboard with login and Stripe billing.",
      },
    ]);
    api.getSettings.mockResolvedValue({
      default_hourly_rate: 95,
      default_contingency_pct: 15,
      default_team_size: 3,
      default_timeline_weeks: 8,
      preferred_ai_mode: "auto",
      gemini_configured: false,
      openai_configured: false,
      active_provider_effective: "heuristic",
    });
    api.listProjects.mockResolvedValue([MOCK_PROJECT]);
  });

  it("renders dashboard KPIs and project cards", async () => {
    render(<App />);
    expect(await screen.findByText("Portfolio Dashboard")).toBeInTheDocument();
    const matches = await screen.findAllByText("MedPulse Telehealth Booking");
    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("74/100")).toBeInTheDocument();
  });

  it("opens New Scope Analysis modal and loads a sample preset", async () => {
    render(<App />);

    await screen.findAllByText("MedPulse Telehealth Booking");
    fireEvent.click(screen.getByRole("button", { name: /Analyze New Brief/i }));

    expect(screen.getByText("New AI Scope Analysis")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /SaaS: Demo SaaS App/i }));

    expect(screen.getByDisplayValue("Demo SaaS App")).toBeInTheDocument();
  });

  it("navigates to Workspace & AI Settings view", async () => {
    render(<App />);

    await screen.findAllByText("MedPulse Telehealth Booking");
    fireEvent.click(screen.getByRole("button", { name: /Workspace & AI Settings/i }));

    await waitFor(() => {
      expect(screen.getByText("Zero-Exposure Key Security")).toBeInTheDocument();
    });
  });
});
