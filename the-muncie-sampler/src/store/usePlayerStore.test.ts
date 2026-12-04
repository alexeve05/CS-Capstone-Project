import { beforeEach, describe, expect, it } from "vitest";
import { usePlayerStore, type Track } from "./usePlayerStore";

const trackA: Track = {
  id: "track-a",
  title: "First Track",
  band: "Band A",
  audioPath: "/audio/a.wav",
};

const trackB: Track = {
  id: "track-b",
  title: "Second Track",
  band: "Band B",
  audioPath: "/audio/b.wav",
};

const trackC: Track = {
  id: "track-c",
  title: "Third Track",
  band: "Band C",
  audioPath: "/audio/c.wav",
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

describe("usePlayerStore", () => {
  beforeEach(() => {
    resetStore();
  });

  it("initializes with expected default state", () => {
    const state = usePlayerStore.getState();
    expect(state.currentTrack).toBeNull();
    expect(state.queue).toEqual([]);
    expect(state.currentIndex).toBe(-1);
    expect(state.isPlaying).toBe(false);
    expect(state.isExpanded).toBe(true);
    expect(state.volume).toBe(1);
    expect(state.isMuted).toBe(false);
    expect(state.likedTrackIds).toEqual([]);
    expect(state.playlistTrackIds).toEqual([]);
  });

  it("plays a single track and resets queue to that track", () => {
    usePlayerStore.setState({ isExpanded: false });
    usePlayerStore.getState().playTrack(trackA);

    const state = usePlayerStore.getState();
    expect(state.currentTrack).toEqual(trackA);
    expect(state.queue).toEqual([trackA]);
    expect(state.currentIndex).toBe(0);
    expect(state.isPlaying).toBe(true);
    expect(state.isExpanded).toBe(true);
  });

  it("plays a queue from a start index", () => {
    usePlayerStore.getState().playQueue([]);
    expect(usePlayerStore.getState().currentTrack).toBeNull();

    usePlayerStore.getState().playQueue([trackA, trackB, trackC]);
    expect(usePlayerStore.getState().currentIndex).toBe(0);
    expect(usePlayerStore.getState().currentTrack).toEqual(trackA);
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    usePlayerStore.getState().playQueue([trackA, trackB, trackC], -5);
    expect(usePlayerStore.getState().currentIndex).toBe(0);
    expect(usePlayerStore.getState().currentTrack).toEqual(trackA);

    usePlayerStore.getState().playQueue([trackA, trackB, trackC], 99);
    expect(usePlayerStore.getState().currentIndex).toBe(2);
    expect(usePlayerStore.getState().currentTrack).toEqual(trackC);

    usePlayerStore.getState().playQueue([trackA, trackB, trackC], 1);
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(usePlayerStore.getState().currentTrack).toEqual(trackB);
  });

  it("navigates next and previous within queue boundaries", () => {
    // Does nothing when queue is empty
    usePlayerStore.getState().nextTrack();
    usePlayerStore.getState().prevTrack();
    expect(usePlayerStore.getState().currentTrack).toBeNull();

    usePlayerStore.getState().playQueue([trackA, trackB, trackC], 0);
    usePlayerStore.getState().pause();

    usePlayerStore.getState().prevTrack();
    expect(usePlayerStore.getState().currentIndex).toBe(0);
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    // Advance to trackB. Resumes playing
    usePlayerStore.getState().nextTrack();
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(usePlayerStore.getState().currentTrack).toEqual(trackB);
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    // Advance to trackC
    usePlayerStore.getState().nextTrack();
    expect(usePlayerStore.getState().currentIndex).toBe(2);
    expect(usePlayerStore.getState().currentTrack).toEqual(trackC);

    // Already at last track
    usePlayerStore.getState().pause();
    usePlayerStore.getState().nextTrack();
    expect(usePlayerStore.getState().currentIndex).toBe(2);
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    // Go back to trackB
    usePlayerStore.getState().prevTrack();
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(usePlayerStore.getState().currentTrack).toEqual(trackB);
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it("toggles play, pauses, toggles expanded, and closes player", () => {
    usePlayerStore.getState().playTrack(trackA);
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    usePlayerStore.getState().togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    usePlayerStore.getState().togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    usePlayerStore.getState().pause();
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    usePlayerStore.getState().toggleExpanded();
    expect(usePlayerStore.getState().isExpanded).toBe(false);
    usePlayerStore.getState().toggleExpanded();
    expect(usePlayerStore.getState().isExpanded).toBe(true);

    usePlayerStore.getState().closePlayer();
    const state = usePlayerStore.getState();
    expect(state.currentTrack).toBeNull();
    expect(state.queue).toEqual([]);
    expect(state.currentIndex).toBe(-1);
    expect(state.isPlaying).toBe(false);
  });

  it("clamps volume between 0 and 1 and updates mute state", () => {
    usePlayerStore.getState().setVolume(0.45);
    expect(usePlayerStore.getState().volume).toBe(0.45);
    expect(usePlayerStore.getState().isMuted).toBe(false);

    usePlayerStore.getState().setVolume(0);
    expect(usePlayerStore.getState().volume).toBe(0);
    expect(usePlayerStore.getState().isMuted).toBe(true);

    usePlayerStore.getState().setVolume(1.8);
    expect(usePlayerStore.getState().volume).toBe(1);
    expect(usePlayerStore.getState().isMuted).toBe(false);

    usePlayerStore.getState().setVolume(-0.3);
    expect(usePlayerStore.getState().volume).toBe(0);
    expect(usePlayerStore.getState().isMuted).toBe(true);

    usePlayerStore.getState().toggleMute();
    expect(usePlayerStore.getState().isMuted).toBe(false);
    usePlayerStore.getState().toggleMute();
    expect(usePlayerStore.getState().isMuted).toBe(true);
  });

  it("toggles liked tracks using trackId or currentTrack fallback", () => {
    // No track active 
    usePlayerStore.getState().toggleLikeTrack();
    expect(usePlayerStore.getState().likedTrackIds).toEqual([]);

    // trackId
    usePlayerStore.getState().toggleLikeTrack("track-b");
    expect(usePlayerStore.getState().likedTrackIds).toEqual(["track-b"]);

    // currentTrack fallback
    usePlayerStore.getState().playTrack(trackA);
    usePlayerStore.getState().toggleLikeTrack();
    expect(usePlayerStore.getState().likedTrackIds).toEqual(["track-b", "track-a"]);

    // Unlike
    usePlayerStore.getState().toggleLikeTrack("track-a");
    expect(usePlayerStore.getState().likedTrackIds).toEqual(["track-b"]);
  });

  it("adds tracks to playlist without duplicates", () => {
    // No track active and no ID provided
    usePlayerStore.getState().addToPlaylist();
    expect(usePlayerStore.getState().playlistTrackIds).toEqual([]);

    usePlayerStore.getState().playTrack(trackA);
    usePlayerStore.getState().addToPlaylist();
    usePlayerStore.getState().addToPlaylist("track-a");
    usePlayerStore.getState().addToPlaylist("track-b");

    expect(usePlayerStore.getState().playlistTrackIds).toEqual(["track-a", "track-b"]);
  });
});
