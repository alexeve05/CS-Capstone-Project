import { describe, expect, it } from "vitest";
import {
  filterAlbums,
  getAlbumBands,
  getAlbumGenres,
  getAllGenres,
  sampleAlbums,
  sortAlbums,
  type CompilationAlbum,
} from "./sampleAlbums";

describe("sampleAlbums helpers", () => {
  it("deduplicates genres and bands for a compilation album", () => {
    const duplicateMetaAlbum: CompilationAlbum = {
      id: "dup-album",
      volumeNumber: 10,
      title: "Dup Album",
      releaseYear: 2026,
      coverBgClass: "bg-stone-300",
      tracks: [
        {
          id: "d1",
          title: "Song 1",
          band: "Same Band",
          genre: "Rock",
          audioPath: "/a.wav",
        },
        {
          id: "d2",
          title: "Song 2",
          band: "Same Band",
          genre: "Rock",
          audioPath: "/b.wav",
        },
        {
          id: "d3",
          title: "Song 3",
          band: "Second Band",
          genre: "Folk",
          audioPath: "/c.wav",
        },
      ],
    };

    expect(getAlbumGenres(duplicateMetaAlbum)).toEqual(["Rock", "Folk"]);
    expect(getAlbumBands(duplicateMetaAlbum)).toEqual([
      "Same Band",
      "Second Band",
    ]);
  });

  it("extracts all unique genres across compilations", () => {
    const genres = getAllGenres(sampleAlbums);
    expect(genres).toEqual([
      "Rock",
      "Folk",
      "Electronic",
      "Indie",
      "Hip-Hop/Rap",
      "Jazz",
      "Country",
    ]);
  });

  it("filters albums by genre, search query across album/track fields, and combined criteria", () => {
    expect(filterAlbums(sampleAlbums, "   ", "All")).toHaveLength(4);

    // Filter by genre only
    expect(filterAlbums(sampleAlbums, "", "Rock").map((a) => a.id)).toEqual([
      "test-album-1",
      "test-album-4",
    ]);
    expect(filterAlbums(sampleAlbums, "", "Jazz").map((a) => a.id)).toEqual([
      "test-album-3",
    ]);
    expect(filterAlbums(sampleAlbums, "", "Classical")).toEqual([]);

    // Search by album title, release year, and volume string
    expect(
      filterAlbums(sampleAlbums, "test album 2", "All").map((a) => a.id),
    ).toEqual(["test-album-2"]);
    expect(filterAlbums(sampleAlbums, "2024", "All").map((a) => a.id)).toEqual([
      "test-album-3",
    ]);
    expect(
      filterAlbums(sampleAlbums, "vol. 4", "All").map((a) => a.id),
    ).toEqual(["test-album-4"]);

    // Search by track title, band name, and track genre
    expect(
      filterAlbums(sampleAlbums, "test track 2", "All"),
    ).toHaveLength(4);
    expect(
      filterAlbums(sampleAlbums, "example band 3", "All").map((a) => a.id),
    ).toEqual(["test-album-2", "test-album-4"]);
    expect(
      filterAlbums(sampleAlbums, "country", "All").map((a) => a.id),
    ).toEqual(["test-album-4"]);

    // Combined search + genre filter
    expect(
      filterAlbums(sampleAlbums, "example band 3", "Rock").map((a) => a.id),
    ).toEqual(["test-album-4"]);
  });

  it("sorts albums by newest, oldest, title-asc, and title-desc without mutating input", () => {
    const tieYearAlbums: CompilationAlbum[] = [
      { ...sampleAlbums[0], id: "a", title: "B", releaseYear: 2025, volumeNumber: 1 },
      { ...sampleAlbums[1], id: "b", title: "A", releaseYear: 2025, volumeNumber: 2 },
      { ...sampleAlbums[2], id: "c", title: "G", releaseYear: 2023, volumeNumber: 3 },
    ];
    const snapshot = tieYearAlbums.map((a) => a.id);

    expect(sortAlbums(tieYearAlbums, "newest").map((a) => a.id)).toEqual([
      "b",
      "a",
      "c",
    ]);
    expect(sortAlbums(tieYearAlbums, "oldest").map((a) => a.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
    expect(sortAlbums(tieYearAlbums, "title-asc").map((a) => a.id)).toEqual([
      "b",
      "a",
      "c",
    ]);
    expect(sortAlbums(tieYearAlbums, "title-desc").map((a) => a.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
    expect(tieYearAlbums.map((a) => a.id)).toEqual(snapshot);
  });
});
