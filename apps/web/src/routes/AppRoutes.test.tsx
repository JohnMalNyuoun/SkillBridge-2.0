import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "./AppRoutes";

function renderRoute(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>
  );
}

describe("AppRoutes", () => {
  it("renders the home page", () => {
    renderRoute("/");
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /knowledge should be within/i
      })
    ).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "SkillBridge" })).not.toHaveLength(0);
  });

  it("renders the not-found page for unknown paths", () => {
    renderRoute("/missing-page");
    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" })
    ).toBeInTheDocument();
  });
});
