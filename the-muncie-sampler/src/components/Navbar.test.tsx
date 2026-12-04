import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "./Navbar";

const { mockUseSession } = vi.hoisted(() => ({
  mockUseSession: vi.fn(),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: mockUseSession,
  },
}));

describe("Navbar", () => {
  beforeEach(() => {
    mockUseSession.mockReset();
  });

  it("renders navigation links and Sign In link when unauthenticated", () => {
    mockUseSession.mockReturnValue({ data: null, isPending: false });
    render(<Navbar />);

    expect(screen.getByRole("link", { name: "The Muncie Sampler" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Albums" })).toHaveAttribute("href", "/albums");
    expect(screen.getByRole("link", { name: "Submit Music" })).toHaveAttribute("href", "/submit");
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("link", { name: "My Account" })).not.toBeInTheDocument();
  });

  it("renders My Account link when user has an active session", () => {
    mockUseSession.mockReturnValue({
      data: { user: { id: "1", name: "User", email: "user@example.com" } },
      isPending: false,
    });
    render(<Navbar />);

    expect(screen.getByRole("link", { name: "My Account" })).toHaveAttribute("href", "/account");
    expect(screen.queryByRole("link", { name: "Sign In" })).not.toBeInTheDocument();
  });
});
