import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/lib/auth.ts",
        "src/lib/auth-client.ts",
        "src/app/api/auth/[...all]/route.ts",
        "src/app/login/page.tsx",
        "src/app/account/page.tsx",
        "src/components/Navbar.tsx",
        "src/store/usePlayerStore.ts",
        "src/components/AudioPlayer.tsx",
        "src/components/AlbumTracklistSidebar.tsx",
        "src/Sampledata/sampleAlbums.ts",
        "src/app/albums/page.tsx",
        "src/app/page.tsx",
      ],
    },
  },
});
