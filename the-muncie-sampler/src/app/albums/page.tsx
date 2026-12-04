"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import {
  getAlbumBands,
  getAlbumGenres,
  sampleAlbums,
  type CompilationAlbum,
} from "@/Sampledata/sampleAlbums";
import AlbumTracklistSidebar from "@/components/AlbumTracklistSidebar";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function AlbumsPage() {
  const { currentTrack, isPlaying, playQueue, togglePlay } = usePlayerStore();
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);

  const selectedAlbum =
    sampleAlbums.find((album) => album.id === selectedAlbumId) ?? null;

  const handleSelectAlbum = (album: CompilationAlbum) => {
    setSelectedAlbumId(album.id);
  };

  const handlePlayAlbum = (
    event: React.MouseEvent<HTMLButtonElement>,
    album: CompilationAlbum,
  ) => {
    event.stopPropagation();
    setSelectedAlbumId(album.id);

    if (currentTrack?.albumId === album.id) {
      togglePlay();
    } else {
      playQueue(album.tracks, 0);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <header className="text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900">
          The Archive
        </h1>
        <p className="mt-3 text-base text-stone-600">
          Browse Muncie Sampler compilation releases.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {sampleAlbums.map((album) => {
          const isAlbumCurrent = currentTrack?.albumId === album.id;
          const isAlbumPlaying = isAlbumCurrent && isPlaying;
          const isSelected = selectedAlbumId === album.id;
          const genres = getAlbumGenres(album);
          const bands = getAlbumBands(album);

          return (
            <div key={album.id} className="group flex flex-col">
              <div
                role="button"
                tabIndex={0}
                onClick={() => handleSelectAlbum(album)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleSelectAlbum(album);
                  }
                }}
                aria-label={`Open ${album.title} tracklist`}
                className={`relative aspect-square w-full rounded-xl border-2 p-5 flex flex-col justify-between transition cursor-pointer select-none ${
                  album.coverBgClass
                } ${
                  isSelected
                    ? "border-stone-900 ring-2 ring-stone-900 ring-offset-2 ring-offset-stone-100"
                    : "border-stone-900 hover:-translate-y-0.5 shadow-[0_4px_0_0_rgba(28,25,23,0.08)]"
                }`}
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-stone-700">
                    The Muncie Sampler
                  </p>
                  <h2 className="mt-3 text-3xl font-black uppercase leading-none tracking-tight text-stone-900">
                    {album.title}
                  </h2>
                </div>

                <div className="flex items-end justify-between">
                  <span className="text-xs font-bold text-stone-700">
                    Vol. {album.volumeNumber} · {album.releaseYear}
                  </span>

                  <button
                    type="button"
                    onClick={(event) => handlePlayAlbum(event, album)}
                    aria-label={
                      isAlbumPlaying
                        ? `Pause ${album.title}`
                        : `Play ${album.title}`
                    }
                    className="w-10 h-10 rounded-full border-2 border-stone-900 bg-white/80 hover:bg-stone-900 hover:text-white text-stone-900 flex items-center justify-center transition cursor-pointer"
                  >
                    {isAlbumPlaying ? (
                      <Pause size={16} />
                    ) : (
                      <Play size={16} className="translate-x-0.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-3">
                <p className="text-sm font-bold text-stone-900">{album.title}</p>
                <p className="text-xs text-stone-600 mt-0.5 truncate">
                  {album.tracks.length} tracks · {genres.join(", ")}
                </p>
                <p className="text-xs text-stone-500 truncate">
                  {bands.join(", ")}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <AlbumTracklistSidebar
        album={selectedAlbum}
        onClose={() => setSelectedAlbumId(null)}
      />
    </div>
  );
}
