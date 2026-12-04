import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./page";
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

describe("Home + AudioPlayer integration", () => {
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

  it("plays, pauses, and navigates queued tracks between the Home track list and AudioPlayer", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Home />
        <AudioPlayer />
      </>,
    );

    expect(screen.getByRole("heading", { name: "The Muncie Sampler" })).toBeInTheDocument();
    expect(screen.getByText("Test Track")).toBeInTheDocument();
    expect(screen.getByText("Test Track 2")).toBeInTheDocument();

    const playButtons = screen.getAllByRole("button", { name: "Play" });
    expect(playButtons).toHaveLength(2);

    // Start playing track 1 from Home list
    await user.click(playButtons[0]);

    expect(usePlayerStore.getState().currentTrack?.id).toBe("test-1");
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(screen.getByText("Track 1 of 2 · 4:05 album")).toBeInTheDocument();

    // Both Home track 1 button and AudioPlayer main button show Pause
    const pauseButtons = screen.getAllByRole("button", { name: "Pause" });
    expect(pauseButtons).toHaveLength(2);

    // Clicking Home track 1 Pause toggles playback off
    await user.click(pauseButtons[0]);
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    // Navigate to track 2 via AudioPlayer Next track button
    await user.click(screen.getByRole("button", { name: "Next track" }));
    expect(usePlayerStore.getState().currentTrack?.id).toBe("test-2");
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(screen.getByText("Track 2 of 2 · 4:05 album")).toBeInTheDocument();

    // Clicking Play on track 1 in Home list switches back to track 1
    const homePlayTrack1 = screen.getAllByRole("button", { name: "Play" })[0];
    await user.click(homePlayTrack1);
    expect(usePlayerStore.getState().currentTrack?.id).toBe("test-1");
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });
});
