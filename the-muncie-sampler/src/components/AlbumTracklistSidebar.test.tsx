import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AlbumTracklistSidebar from "./AlbumTracklistSidebar";
import { sampleAlbums, type CompilationAlbum } from "@/Sampledata/sampleAlbums";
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

describe("AlbumTracklistSidebar", () => {
  beforeEach(() => {
    resetStore();
  });

  it("renders nothing when album is null", () => {
    const onClose = vi.fn();
    const { container } = render(
      <AlbumTracklistSidebar album={null} onClose={onClose} />,
    );
    expect(container.firstChild).toBeNull();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("renders compilation metadata, band links, and handles single-track / plain-band edge cases", () => {
    const singleTrackAlbum: CompilationAlbum = {
      id: "single-album",
      volumeNumber: 9,
      title: "Single Track Vol",
      releaseYear: 2026,
      coverBgClass: "bg-stone-300",
      tracks: [
        {
          id: "solo-1",
          title: "Solo Song",
          band: "No Link Band",
          genre: "Indie",
          audioPath: "/testAudio/TestTrack.wav",
          albumId: "single-album",
        },
      ],
    };

    const { rerender } = render(
      <AlbumTracklistSidebar album={sampleAlbums[0]} onClose={vi.fn()} />,
    );

    expect(
      screen.getByRole("complementary", { name: "Test Album 1 tracklist" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 tracks")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Example Band 1" })).toHaveAttribute(
      "href",
      "/bands/example-band-1",
    );

    // Rerender with single-track album without bandId and an empty-tracks album
    rerender(<AlbumTracklistSidebar album={singleTrackAlbum} onClose={vi.fn()} />);
    expect(screen.getByText("1 track")).toBeInTheDocument();
    expect(screen.getByText("No Link Band")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "No Link Band" }),
    ).not.toBeInTheDocument();

    rerender(
      <AlbumTracklistSidebar
        album={{ ...singleTrackAlbum, tracks: [] }}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("0 tracks")).toBeInTheDocument();
  });

  it("plays and pauses the full album or individual tracks from the sidebar", async () => {
    const user = userEvent.setup();
    render(<AlbumTracklistSidebar album={sampleAlbums[0]} onClose={vi.fn()} />);

    // Play full album from header button
    await user.click(screen.getByRole("button", { name: "Play Album" }));
    expect(usePlayerStore.getState().currentTrack?.id).toBe("album-1-track-1");
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(screen.getByRole("button", { name: "Pause Album" })).toBeInTheDocument();

    // Pause full album via header button
    await user.click(screen.getByRole("button", { name: "Pause Album" }));
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    // Start from Track 2 directly via track button
    await user.click(screen.getByRole("button", { name: "Play Test Track 2" }));
    expect(usePlayerStore.getState().currentTrack?.id).toBe("album-1-track-2");
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    // Clicking active Track 2 button pauses it
    await user.click(screen.getByRole("button", { name: "Pause Test Track 2" }));
    expect(usePlayerStore.getState().isPlaying).toBe(false);
  });

  it("closes with Close button, Escape key, and mobile backdrop", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(
      <AlbumTracklistSidebar album={sampleAlbums[0]} onClose={onClose} />,
    );

    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Close tracklist" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    const backdrop = container.querySelector('[aria-hidden="true"]')!;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
