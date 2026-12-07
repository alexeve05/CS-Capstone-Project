"use client";

import { useState } from "react";
import { Pause, Play, Search, X } from "lucide-react";
import {
  filterAlbums,
  getAlbumBands,
  getAlbumGenres,
  getAllGenres,
  sampleAlbums,
  sortAlbums,
  type AlbumSortOption,
  type CompilationAlbum,
} from "@/Sampledata/sampleAlbums";
import AlbumTracklistSidebar from "@/components/AlbumTracklistSidebar";
import { usePlayerStore } from "@/store/usePlayerStore";

const ALL_GENRES = getAllGenres(sampleAlbums);

export default function AlbumsPage() {
  const { currentTrack, isPlaying, playQueue, togglePlay } = usePlayerStore();
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [sortBy, setSortBy] = useState<AlbumSortOption>("newest");

  const filteredAlbums = sortAlbums(
    filterAlbums(sampleAlbums, searchQuery, selectedGenre),
    sortBy,
  );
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

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedGenre("All");
    setSortBy("newest");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <header className="text-center mb-8">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900">
          The Archive
        </h1>
        <p className="mt-3 text-base text-stone-600">
          Browse Muncie Sampler compilation releases.
        </p>
      </header>

      {/* Search and Genre Filter Bar */}
      <section
        aria-label="Archive filters"
        className="mb-10 rounded-2xl border-2 border-stone-900 bg-stone-200/70 p-4 sm:p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search an artist, genre, song, or album"
              aria-label="Search archive"
              className="w-full rounded-full border border-stone-400 bg-white pl-10 pr-9 py-2 text-sm text-stone-900 placeholder:text-stone-500 focus:border-stone-900 focus:outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="album-sort"
                className="text-xs font-semibold text-stone-700 whitespace-nowrap"
              >
                Sort by
              </label>
              <select
                id="album-sort"
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as AlbumSortOption)
                }
                aria-label="Sort releases"
                className="rounded-lg border border-stone-400 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 focus:border-stone-900 focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title-asc">Title (A–Z)</option>
                <option value="title-desc">Title (Z–A)</option>
              </select>
            </div>

            <p className="text-xs font-semibold text-stone-600 whitespace-nowrap">
              Showing {filteredAlbums.length} of {sampleAlbums.length} releases
            </p>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedGenre("All")}
            aria-pressed={selectedGenre === "All"}
            className={`px-3.5 py-1.5 text-xs font-semibold border rounded-md transition cursor-pointer ${
              selectedGenre === "All"
                ? "bg-stone-900 text-white border-stone-900"
                : "bg-white text-stone-700 border-stone-400 hover:border-stone-900 hover:text-stone-900"
            }`}
          >
            All releases
          </button>

          {ALL_GENRES.map((genre) => {
            const isActive = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(isActive ? "All" : genre)}
                aria-pressed={isActive}
                className={`px-3.5 py-1.5 text-xs font-semibold border rounded-md transition cursor-pointer ${
                  isActive
                    ? "bg-stone-900 text-white border-stone-900"
                    : "bg-white text-stone-700 border-stone-400 hover:border-stone-900 hover:text-stone-900"
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {filteredAlbums.length === 0 ? (
        <div className="rounded-2xl border-2 border-stone-900 bg-white p-12 text-center">
          <p className="text-base font-bold text-stone-900">
            No compilation releases match your filters.
          </p>
          <p className="mt-1 text-sm text-stone-600">
            Try searching for another artist, song, or genre.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 transition cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredAlbums.map((album) => {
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
                  <p className="text-sm font-bold text-stone-900">
                    {album.title}
                  </p>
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
      )}

      <AlbumTracklistSidebar
        album={selectedAlbum}
        onClose={() => setSelectedAlbumId(null)}
      />
    </div>
  );
}
