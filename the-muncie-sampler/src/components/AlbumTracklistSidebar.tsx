"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Disc3, Pause, Play, X } from "lucide-react";
import {
  getAlbumGenres,
  type CompilationAlbum,
} from "@/Sampledata/sampleAlbums";
import { usePlayerStore } from "@/store/usePlayerStore";

interface AlbumTracklistSidebarProps {
  album: CompilationAlbum | null;
  onClose: () => void;
}

export default function AlbumTracklistSidebar({
  album,
  onClose,
}: AlbumTracklistSidebarProps) {
  const { currentTrack, isPlaying, playQueue, togglePlay } = usePlayerStore();

  useEffect(() => {
    if (!album) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [album, onClose]);

  if (!album) return null;

  const genres = getAlbumGenres(album);
  const isAlbumCurrent = currentTrack?.albumId === album.id;
  const isAlbumPlaying = isAlbumCurrent && isPlaying;

  const handleAlbumPlayToggle = () => {
    if (isAlbumCurrent) {
      togglePlay();
    } else {
      playQueue(album.tracks, 0);
    }
  };

  const handleTrackClick = (trackId: string, index: number) => {
    if (currentTrack?.id === trackId) {
      togglePlay();
    } else {
      playQueue(album.tracks, index);
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 top-16 bg-stone-900/25 z-30 sm:hidden"
      />

      <aside
        aria-label={`${album.title} tracklist`}
        className="fixed top-16 right-0 bottom-0 z-40 w-full sm:w-96 bg-white border-l-2 border-stone-900 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="p-6 border-b border-stone-200 bg-stone-50">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-14 h-14 rounded-lg border-2 border-stone-900 flex flex-col items-center justify-center shrink-0 ${album.coverBgClass}`}
              >
                <Disc3 size={18} className="text-stone-900" />
                <span className="text-[10px] font-black uppercase mt-0.5">
                  Vol. {album.volumeNumber}
                </span>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Vol. {album.volumeNumber} · {album.releaseYear}
                </p>
                <h2 className="text-xl font-extrabold text-stone-900 truncate">
                  {album.title}
                </h2>
                <p className="text-xs text-stone-600 mt-0.5">
                  {album.tracks.length}{" "}
                  {album.tracks.length === 1 ? "track" : "tracks"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close tracklist"
              className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200 transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {genres.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {genres.map((genre) => (
                <span
                  key={genre}
                  className="px-2.5 py-0.5 text-xs font-semibold rounded-full border border-stone-300 bg-white text-stone-700"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleAlbumPlayToggle}
            className="mt-4 w-full py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {isAlbumPlaying ? (
              <>
                <Pause size={16} />
                <span>Pause Album</span>
              </>
            ) : (
              <>
                <Play size={16} className="translate-x-0.5" />
                <span>Play Album</span>
              </>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-28">
          <h3 className="px-2 mb-2 text-xs font-bold uppercase tracking-wider text-stone-500">
            Compilation Tracklist
          </h3>

          <ol className="space-y-2">
            {album.tracks.map((track, index) => {
              const isThisTrackCurrent = currentTrack?.id === track.id;
              const isThisTrackPlaying = isThisTrackCurrent && isPlaying;

              return (
                <li
                  key={track.id}
                  className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition ${
                    isThisTrackCurrent
                      ? "border-stone-900 bg-stone-100"
                      : "border-stone-200 bg-white hover:border-stone-400"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-xs font-bold tabular-nums text-stone-400 text-center shrink-0">
                      {index + 1}
                    </span>

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stone-900 truncate">
                        {track.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-stone-600 mt-0.5 min-w-0">
                        {track.bandId ? (
                          <Link
                            href={`/bands/${track.bandId}`}
                            className="hover:text-stone-900 hover:underline truncate"
                          >
                            {track.band}
                          </Link>
                        ) : (
                          <span className="truncate">{track.band}</span>
                        )}
                        <span className="text-stone-300 shrink-0">·</span>
                        <span className="px-1.5 py-0.5 text-[11px] font-medium rounded bg-stone-100 text-stone-600 border border-stone-200 shrink-0">
                          {track.genre}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTrackClick(track.id, index)}
                    aria-label={
                      isThisTrackPlaying
                        ? `Pause ${track.title}`
                        : `Play ${track.title}`
                    }
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
                      isThisTrackCurrent
                        ? "bg-stone-900 text-white hover:bg-stone-800"
                        : "border border-stone-300 bg-stone-50 text-stone-900 hover:bg-stone-900 hover:text-white hover:border-stone-900"
                    }`}
                  >
                    {isThisTrackPlaying ? (
                      <Pause size={15} />
                    ) : (
                      <Play size={15} className="translate-x-0.5" />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </aside>
    </>
  );
}
