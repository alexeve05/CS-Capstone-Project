import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccountPage from "./page";

const { mockPush, mockUseSession, mockSignOut } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockUseSession: vi.fn(),
  mockSignOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: mockUseSession,
    signOut: mockSignOut,
  },
}));

describe("AccountPage", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockSignOut.mockReset();
  });

  it("shows loading state while session is pending", () => {
    mockUseSession.mockReturnValue({ data: null, isPending: true });
    render(<AccountPage />);

    expect(screen.getByText("Loading profile")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated users to /login", () => {
    mockUseSession.mockReturnValue({ data: null, isPending: false });
    const { container } = render(<AccountPage />);

    expect(container.firstChild).toBeNull();
    expect(mockPush).toHaveBeenCalledWith("/login");
  });

  it("displays authenticated user profile details", () => {
    mockUseSession.mockReturnValue({
      data: {
        user: {
          id: "user-1",
          name: "Muncie Artist",
          email: "artist@muncie.local",
        },
      },
      isPending: false,
    });

    render(<AccountPage />);

    expect(screen.getByRole("heading", { name: "Account Settings" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Profile Details" })).toBeInTheDocument();

    const nameInput = screen.getByDisplayValue("Muncie Artist");
    const emailInput = screen.getByDisplayValue("artist@muncie.local");
    expect(nameInput).toBeDisabled();
    expect(emailInput).toBeDisabled();
  });

  it("signs out and navigates to home page when Sign Out is clicked", async () => {
    const user = userEvent.setup();
    mockUseSession.mockReturnValue({
      data: {
        user: {
          id: "user-1",
          name: "Muncie Artist",
          email: "artist@muncie.local",
        },
      },
      isPending: false,
    });
    mockSignOut.mockImplementation(async ({ fetchOptions }) => {
      fetchOptions.onSuccess();
    });

    render(<AccountPage />);

    await user.click(screen.getByRole("button", { name: "Sign Out" }));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledWith({
        fetchOptions: {
          onSuccess: expect.any(Function),
        },
      });
      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });
});
