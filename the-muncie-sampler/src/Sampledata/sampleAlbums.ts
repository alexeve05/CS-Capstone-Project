import type { Track } from "@/store/usePlayerStore";

export interface AlbumTrack extends Track {
  genre: string;
}

export interface CompilationAlbum {
  id: string;
  volumeNumber: number;
  title: string;
  releaseYear: number;
  coverBgClass: string;
  tracks: AlbumTrack[];
}

export const sampleAlbums: CompilationAlbum[] = [
  {
    id: "test-album-1",
    volumeNumber: 1,
    title: "Test Album 1",
    releaseYear: 2026,
    coverBgClass: "bg-stone-300 text-stone-900",
    tracks: [
      {
        id: "album-1-track-1",
        title: "Test Track 1",
        band: "Example Band 1",
        bandId: "example-band-1",
        genre: "Rock",
        audioPath: "/testAudio/TestTrack.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-1",
        albumTitle: "Test Album 1",
        albumTrackCount: 2,
      },
      {
        id: "album-1-track-2",
        title: "Test Track 2",
        band: "Example Band 2",
        bandId: "example-band-2",
        genre: "Folk",
        audioPath: "/testAudio/TestTrack2.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-1",
        albumTitle: "Test Album 1",
        albumTrackCount: 2,
      },
    ],
  },
  {
    id: "test-album-2",
    volumeNumber: 2,
    title: "Test Album 2",
    releaseYear: 2025,
    coverBgClass: "bg-slate-300 text-stone-900",
    tracks: [
      {
        id: "album-2-track-1",
        title: "Test Track 1",
        band: "Example Band 2",
        bandId: "example-band-2",
        genre: "Electronic",
        audioPath: "/testAudio/TestTrack2.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-2",
        albumTitle: "Test Album 2",
        albumTrackCount: 2,
      },
      {
        id: "album-2-track-2",
        title: "Test Track 2",
        band: "Example Band 3",
        bandId: "example-band-3",
        genre: "Indie",
        audioPath: "/testAudio/TestTrack.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-2",
        albumTitle: "Test Album 2",
        albumTrackCount: 2,
      },
    ],
  },
  {
    id: "test-album-3",
    volumeNumber: 3,
    title: "Test Album 3",
    releaseYear: 2024,
    coverBgClass: "bg-orange-200 text-stone-900",
    tracks: [
      {
        id: "album-3-track-1",
        title: "Test Track 1",
        band: "Example Band 1",
        bandId: "example-band-1",
        genre: "Hip-Hop/Rap",
        audioPath: "/testAudio/TestTrack.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-3",
        albumTitle: "Test Album 3",
        albumTrackCount: 2,
      },
      {
        id: "album-3-track-2",
        title: "Test Track 2",
        band: "Example Band 4",
        bandId: "example-band-4",
        genre: "Jazz",
        audioPath: "/testAudio/TestTrack2.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-3",
        albumTitle: "Test Album 3",
        albumTrackCount: 2,
      },
    ],
  },
  {
    id: "test-album-4",
    volumeNumber: 4,
    title: "Test Album 4",
    releaseYear: 2023,
    coverBgClass: "bg-lime-200 text-stone-900",
    tracks: [
      {
        id: "album-4-track-1",
        title: "Test Track 1",
        band: "Example Band 3",
        bandId: "example-band-3",
        genre: "Rock",
        audioPath: "/testAudio/TestTrack2.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-4",
        albumTitle: "Test Album 4",
        albumTrackCount: 2,
      },
      {
        id: "album-4-track-2",
        title: "Test Track 2",
        band: "Example Band 4",
        bandId: "example-band-4",
        genre: "Country",
        audioPath: "/testAudio/TestTrack.wav",
        coverArt: "/testImages/Album.jpeg",
        albumId: "test-album-4",
        albumTitle: "Test Album 4",
        albumTrackCount: 2,
      },
    ],
  },
];

export function getAlbumGenres(album: CompilationAlbum): string[] {
  return Array.from(new Set(album.tracks.map((track) => track.genre)));
}

export function getAlbumBands(album: CompilationAlbum): string[] {
  return Array.from(new Set(album.tracks.map((track) => track.band)));
}

export function getAllGenres(albums: CompilationAlbum[]): string[] {
  return Array.from(
    new Set(albums.flatMap((album) => album.tracks.map((track) => track.genre))),
  );
}

export function filterAlbums(
  albums: CompilationAlbum[],
  searchQuery: string,
  selectedGenre: string,
): CompilationAlbum[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return albums.filter((album) => {
    const matchesGenre =
      selectedGenre === "All" ||
      album.tracks.some((track) => track.genre === selectedGenre);

    if (!matchesGenre) return false;
    if (!normalizedQuery) return true;

    const albumMatches =
      album.title.toLowerCase().includes(normalizedQuery) ||
      String(album.releaseYear).includes(normalizedQuery) ||
      `vol. ${album.volumeNumber}`.includes(normalizedQuery);

    if (albumMatches) return true;

    return album.tracks.some(
      (track) =>
        track.title.toLowerCase().includes(normalizedQuery) ||
        track.band.toLowerCase().includes(normalizedQuery) ||
        track.genre.toLowerCase().includes(normalizedQuery),
    );
  });
}

export type AlbumSortOption = "newest" | "oldest" | "title-asc" | "title-desc";

export function sortAlbums(
  albums: CompilationAlbum[],
  sortBy: AlbumSortOption,
): CompilationAlbum[] {
  const copy = [...albums];
  switch (sortBy) {
    case "oldest":
      return copy.sort(
        (a, b) => a.releaseYear - b.releaseYear || a.volumeNumber - b.volumeNumber,
      );
    case "title-asc":
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case "title-desc":
      return copy.sort((a, b) => b.title.localeCompare(a.title));
    case "newest":
    default:
      return copy.sort(
        (a, b) => b.releaseYear - a.releaseYear || b.volumeNumber - a.volumeNumber,
      );
  }
}
