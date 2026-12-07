import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AlbumsPage from "./page";
import AudioPlayer from "@/components/AudioPlayer";
import { usePlayerStore } from "@/store/usePlayerStore";

function resetStore() {
  usePlayerStore.setState({
    currentTrack: null,
    queue: [],
    currentIndex: -1,
    isPlaying: false,
    isExpanded: true,
    volume: 1,
    isMuted: false,
    likedTrackIds: [],
    playlistTrackIds: [],
  });
}

describe("AlbumsPage + Sidebar + AudioPlayer functional flow", () => {
  beforeEach(() => {
    resetStore();
    Object.defineProperty(HTMLMediaElement.prototype, "play", {
      configurable: true,
      writable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    Object.defineProperty(HTMLMediaElement.prototype, "pause", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });

  it("opens tracklist sidebar on card click or Enter/Space keys and closes cleanly", async () => {
    const user = userEvent.setup();
    render(<AlbumsPage />);

    expect(
      screen.getByRole("heading", { name: "The Archive" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Showing 4 of 4 releases")).toBeInTheDocument();

    const album1Card = screen.getByRole("button", {
      name: "Open Test Album 1 tracklist",
    });
    await user.click(album1Card);

    expect(
      screen.getByRole("complementary", { name: "Test Album 1 tracklist" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close tracklist" }));
    expect(
      screen.queryByRole("complementary", { name: "Test Album 1 tracklist" }),
    ).not.toBeInTheDocument();

    const album2Card = screen.getByRole("button", {
      name: "Open Test Album 2 tracklist",
    });
    fireEvent.keyDown(album2Card, { key: "Tab" });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();

    fireEvent.keyDown(album2Card, { key: "Enter" });
    expect(
      screen.getByRole("complementary", { name: "Test Album 2 tracklist" }),
    ).toBeInTheDocument();

    const album3Card = screen.getByRole("button", {
      name: "Open Test Album 3 tracklist",
    });
    fireEvent.keyDown(album3Card, { key: " " });
    expect(
      screen.getByRole("complementary", { name: "Test Album 3 tracklist" }),
    ).toBeInTheDocument();
  });

  it("plays and pauses compilations from cover buttons and sidebar tracks into AudioPlayer", async () => {
    const user = userEvent.setup();
    render(
      <>
        <AlbumsPage />
        <AudioPlayer />
      </>,
    );

    // Clicking corner Play button starts playback and opens the tracklist sidebar
    await user.click(screen.getByRole("button", { name: "Play Test Album 1" }));

    expect(usePlayerStore.getState().currentTrack?.id).toBe("album-1-track-1");
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    const sidebar = screen.getByRole("complementary", {
      name: "Test Album 1 tracklist",
    });
    expect(sidebar).toBeInTheDocument();
    expect(screen.getByText("Track 1 of 2")).toBeInTheDocument();

    // Clicking corner Pause button toggles playback off while keeping sidebar open
    await user.click(
      screen.getByRole("button", { name: "Pause Test Album 1" }),
    );
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    expect(sidebar).toBeInTheDocument();

    // Selecting Track 2 inside the sidebar updates AudioPlayer to Track 2
    await user.click(
      within(sidebar).getByRole("button", { name: "Play Test Track 2" }),
    );
    expect(usePlayerStore.getState().currentTrack?.id).toBe("album-1-track-2");
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(screen.getByText("Track 2 of 2")).toBeInTheDocument();
  });

  it("filters by search query, genre, sorts releases, and resets from empty state", async () => {
    const user = userEvent.setup();
    render(<AlbumsPage />);

    const searchInput = screen.getByRole("searchbox", {
      name: "Search archive",
    });
    await user.type(searchInput, "Example Band 3");
    expect(screen.getByText("Showing 2 of 4 releases")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Open Test Album 1 tracklist" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open Test Album 2 tracklist" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open Test Album 4 tracklist" }),
    ).toBeInTheDocument();

    // Clear search X button restores all 4 releases
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByText("Showing 4 of 4 releases")).toBeInTheDocument();

    // Genre filter toggle on/off and All releases button
    const filterSection = screen.getByRole("region", {
      name: "Archive filters",
    });
    const rockPill = within(filterSection).getByRole("button", { name: "Rock" });
    await user.click(rockPill);
    expect(rockPill).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Showing 2 of 4 releases")).toBeInTheDocument();

    // Clicking active genre toggles back to All
    await user.click(rockPill);
    expect(screen.getByText("Showing 4 of 4 releases")).toBeInTheDocument();

    await user.click(within(filterSection).getByRole("button", { name: "Jazz" }));
    expect(screen.getByText("Showing 1 of 4 releases")).toBeInTheDocument();
    await user.click(
      within(filterSection).getByRole("button", { name: "All releases" }),
    );
    expect(screen.getByText("Showing 4 of 4 releases")).toBeInTheDocument();

    // Sort dropdown reorders rendered album cards
    const sortSelect = screen.getByRole("combobox", { name: "Sort releases" });
    await user.selectOptions(sortSelect, "oldest");
    const oldestOrder = screen
      .getAllByRole("heading", { level: 2 })
      .map((h) => h.textContent);
    expect(oldestOrder).toEqual([
      "Test Album 4",
      "Test Album 3",
      "Test Album 2",
      "Test Album 1",
    ]);

    await user.selectOptions(sortSelect, "title-desc");
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      "Test Album 4",
      "Test Album 3",
      "Test Album 2",
      "Test Album 1",
    ]);

    await user.selectOptions(sortSelect, "title-asc");
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      "Test Album 1",
      "Test Album 2",
      "Test Album 3",
      "Test Album 4",
    ]);

    // Empty state + Clear filters resets search, genre, and sort
    await user.type(searchInput, "no matching compilation");
    expect(
      screen.getByText("No compilation releases match your filters."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Showing 4 of 4 releases")).toBeInTheDocument();
    expect(sortSelect).toHaveValue("newest");
  });
});
