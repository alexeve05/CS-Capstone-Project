import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AudioPlayer from "./AudioPlayer";
import { usePlayerStore, type Track } from "@/store/usePlayerStore";

const fullTrack: Track = {
  id: "t1",
  title: "test track 1",
  band: "test band 1",
  bandId: "test-band-1",
  bandPhoto: "/images/Album.jpeg",
  audioPath: "/audio/TestTrack.wav",
  coverArt: "/images/Album.jpeg",
  albumId: "vol-1",
  albumTitle: "Muncie Sampler Vol. 1",
  albumTrackCount: 2,
  albumTotalDuration: 245,
};

const minimalTrack: Track = {
  id: "t2",
  title: "test track 2",
  band: "test band 2",
  audioPath: "/audio/TestTrack2.wav",
};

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

describe("AudioPlayer", () => {
  let playMock: ReturnType<typeof vi.fn>;
  let pauseMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetStore();
    playMock = vi.fn().mockResolvedValue(undefined);
    pauseMock = vi.fn();
    Object.defineProperty(HTMLMediaElement.prototype, "play", {
      configurable: true,
      writable: true,
      value: playMock,
    });
    Object.defineProperty(HTMLMediaElement.prototype, "pause", {
      configurable: true,
      writable: true,
      value: pauseMock,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing when no track is loaded", () => {
    const { container } = render(<AudioPlayer />);
    expect(container.firstChild).toBeNull();
  });

  it("renders full track metadata, links, and syncs audio element playback", () => {
    usePlayerStore.getState().playQueue([fullTrack, minimalTrack], 0);
    const { container } = render(<AudioPlayer />);

    const audio = container.querySelector("audio")!;
    expect(audio).toHaveAttribute("src", "/audio/TestTrack.wav");
    expect(playMock).toHaveBeenCalledTimes(1);

    expect(screen.getByText("test track 1")).toBeInTheDocument();
    expect(screen.getByAltText("Cover")).toHaveAttribute("src", "/images/Album.jpeg");
    expect(screen.getByAltText("test band 1 photo")).toHaveAttribute(
      "src",
      "/images/Album.jpeg",
    );

    const bandLink = screen.getByRole("link", { name: "test band 1" });
    expect(bandLink).toHaveAttribute("href", "/bands/test-band-1");

    const albumLink = screen.getByRole("link", { name: "Muncie Sampler Vol. 1" });
    expect(albumLink).toHaveAttribute("href", "/albums/vol-1");

    expect(screen.getByText("Track 1 of 2 · 4:05 album")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous track" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next track" })).toBeEnabled();
  });

  it("renders fallback initials, plain band text, and default album label when optional fields are omitted", () => {
    usePlayerStore.getState().playTrack({
      ...minimalTrack,
      albumId: "vol-2",
    });
    render(<AudioPlayer />);

    expect(screen.getByText("MS")).toBeInTheDocument();
    expect(screen.getByText("T")).toBeInTheDocument();
    expect(screen.getByText("test band 2")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /test band 2/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Album" })).toHaveAttribute("href", "/albums/vol-2");
    expect(screen.queryByText(/Track 1 of/)).not.toBeInTheDocument();
  });

  it("toggles play/pause and handles audio play() rejections", async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    playMock.mockRejectedValueOnce(new Error("Autoplay blocked"));

    usePlayerStore.getState().playTrack(fullTrack);
    render(<AudioPlayer />);

    expect(playMock).toHaveBeenCalled();
    await act(async () => {
      await Promise.resolve();
    });
    expect(consoleErrorSpy).toHaveBeenCalled();

    const pauseBtn = screen.getByRole("button", { name: "Pause" });
    await user.click(pauseBtn);
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    expect(pauseMock).toHaveBeenCalled();

    const playBtn = screen.getByRole("button", { name: "Play" });
    await user.click(playBtn);
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(playMock).toHaveBeenCalledTimes(2);
  });

  it("ignores AbortError on rapid track switches and rewinds when tracks share audioPath", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const abortError = Object.assign(new Error("The operation was aborted."), {
      name: "AbortError",
    });
    playMock.mockRejectedValueOnce(abortError);

    const sharedAudioTrackB: Track = {
      ...minimalTrack,
      id: "t-shared",
      audioPath: fullTrack.audioPath,
    };

    usePlayerStore.getState().playQueue([fullTrack, sharedAudioTrackB], 0);
    const { container } = render(<AudioPlayer />);
    const audio = container.querySelector("audio") as HTMLAudioElement;

    await act(async () => {
      await Promise.resolve();
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    let currentTimeVal = 42;
    Object.defineProperty(audio, "currentTime", {
      configurable: true,
      get: () => currentTimeVal,
      set: (v: number) => {
        currentTimeVal = v;
      },
    });
    Object.defineProperty(audio, "duration", { configurable: true, value: 180 });
    fireEvent.durationChange(audio);
    expect(screen.getByText("3:00")).toBeInTheDocument();

    act(() => {
      usePlayerStore.getState().nextTrack();
    });

    expect(currentTimeVal).toBe(0);
    expect(screen.getByText("3:00")).toBeInTheDocument();
  });

  it("handles metadata, time updates, seeking, and track end transitions", () => {
    usePlayerStore.getState().playQueue([fullTrack, minimalTrack], 0);
    const { container } = render(<AudioPlayer />);
    const audio = container.querySelector("audio") as HTMLAudioElement;

    Object.defineProperty(audio, "duration", { configurable: true, value: 125 });
    fireEvent.loadedMetadata(audio);
    expect(screen.getByText("2:05")).toBeInTheDocument();

    let currentTimeVal = 30;
    Object.defineProperty(audio, "currentTime", {
      configurable: true,
      get: () => currentTimeVal,
      set: (v: number) => {
        currentTimeVal = v;
      },
    });

    fireEvent.timeUpdate(audio);
    expect(screen.getByText("0:30")).toBeInTheDocument();

    const progressSlider = screen.getByLabelText("Track progress") as HTMLInputElement;
    fireEvent.mouseDown(progressSlider);
    fireEvent.change(progressSlider, { target: { value: "65" } });
    expect(screen.getByText("1:05")).toBeInTheDocument();

    currentTimeVal = 32;
    fireEvent.timeUpdate(audio);
    expect(screen.getByText("1:05")).toBeInTheDocument();

    fireEvent.mouseUp(progressSlider, { target: { value: "65" } });
    expect(currentTimeVal).toBe(65);

    fireEvent.touchStart(progressSlider);
    fireEvent.change(progressSlider, { target: { value: "80" } });
    fireEvent.touchEnd(progressSlider, { target: { value: "80" } });
    expect(currentTimeVal).toBe(80);

    fireEvent.keyUp(progressSlider, { target: { value: "90" } });
    expect(currentTimeVal).toBe(90);

    // first track end advances to second track
    fireEvent.ended(audio);
    expect(usePlayerStore.getState().currentTrack?.id).toBe("t2");
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    // last track end pauses and resets time to 0
    fireEvent.ended(audio);
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    expect(screen.getAllByText("0:00").length).toBeGreaterThanOrEqual(1);
  });

  it("navigates next and previous tracks with buttons", async () => {
    const user = userEvent.setup();
    usePlayerStore.getState().playQueue([fullTrack, minimalTrack], 0);
    render(<AudioPlayer />);

    await user.click(screen.getByRole("button", { name: "Next track" }));
    expect(usePlayerStore.getState().currentTrack?.id).toBe("t2");
    expect(screen.getByText("test track 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous track" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next track" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Previous track" }));
    expect(usePlayerStore.getState().currentTrack?.id).toBe("t1");
    expect(screen.getByText("test track 1")).toBeInTheDocument();
  });

  it("toggles like state and handles add to playlist temporary confirmation", () => {
    vi.useFakeTimers();
    usePlayerStore.getState().playTrack(fullTrack);
    render(<AudioPlayer />);

    const likeBtn = screen.getByRole("button", { name: "Like track" });
    expect(likeBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(likeBtn);

    const unlikeBtn = screen.getByRole("button", { name: "Unlike track" });
    expect(unlikeBtn).toHaveAttribute("aria-pressed", "true");
    expect(usePlayerStore.getState().likedTrackIds).toEqual(["t1"]);

    const playlistBtn = screen.getByRole("button", { name: "Add to playlist" });
    fireEvent.click(playlistBtn);
    expect(usePlayerStore.getState().playlistTrackIds).toEqual(["t1"]);
    expect(screen.getByText("Added")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByText("In Playlist")).toBeInTheDocument();
  });

  it("controls volume slider and mute toggle and syncs with audio element", () => {
    usePlayerStore.getState().playTrack(fullTrack);
    const { container } = render(<AudioPlayer />);
    const audio = container.querySelector("audio") as HTMLAudioElement;

    const volumeSlider = screen.getByLabelText("Volume") as HTMLInputElement;
    fireEvent.change(volumeSlider, { target: { value: "0.4" } });
    expect(usePlayerStore.getState().volume).toBe(0.4);
    expect(audio.volume).toBeCloseTo(0.4);
    expect(audio.muted).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Mute" }));
    expect(usePlayerStore.getState().isMuted).toBe(true);
    expect(audio.muted).toBe(true);
    expect(screen.getByRole("button", { name: "Unmute" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Unmute" }));
    expect(usePlayerStore.getState().isMuted).toBe(false);
    expect(audio.muted).toBe(false);
  });

  it("minimizes, toggles play and expands from minimized view, and closes player", async () => {
    const user = userEvent.setup();
    usePlayerStore.getState().playTrack(fullTrack);
    const { container } = render(<AudioPlayer />);

    await user.click(screen.getByTitle("Minimize Player"));
    expect(usePlayerStore.getState().isExpanded).toBe(false);
    expect(screen.queryByTitle("Minimize Player")).not.toBeInTheDocument();

    // Minimized controls
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    // Expand
    await user.click(screen.getByRole("button", { name: /test track 1/i }));
    expect(usePlayerStore.getState().isExpanded).toBe(true);
    expect(screen.getByTitle("Minimize Player")).toBeInTheDocument();

    // Minimize again and close 
    await user.click(screen.getByTitle("Minimize Player"));
    await user.click(screen.getByRole("button", { name: "Close Player" }));
    expect(usePlayerStore.getState().currentTrack).toBeNull();
    expect(container.firstChild).toBeNull();
  });

  it("closes player from expanded view and renders minimized fallback cover", async () => {
    const user = userEvent.setup();
    usePlayerStore.getState().playTrack({
      ...minimalTrack,
      band: "   ",
    });
    const { container } = render(<AudioPlayer />);

    // Blank band falls back to "MS" 
    expect(screen.getAllByText("MS").length).toBeGreaterThanOrEqual(2);
    const audio = container.querySelector("audio") as HTMLAudioElement;
    Object.defineProperty(audio, "duration", { configurable: true, value: Number.NaN });
    fireEvent.loadedMetadata(audio);
    expect(screen.getAllByText("0:00").length).toBeGreaterThanOrEqual(2);

    // Minimized without coverArt falls back to "MS"
    await user.click(screen.getByTitle("Minimize Player"));
    expect(screen.getByText("MS")).toBeInTheDocument();

    // Expand again and close
    await user.click(screen.getByRole("button", { name: /test track 2/i }));
    await user.click(screen.getByTitle("Close Player"));
    expect(usePlayerStore.getState().currentTrack).toBeNull();
    expect(container.firstChild).toBeNull();
  });
});
