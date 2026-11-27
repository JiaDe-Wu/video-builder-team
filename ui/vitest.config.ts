import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

/**
 * The three host-provided specifiers have no npm package (the dashboard supplies them at runtime
 * through its import map), so tests alias them to behavioural stubs under src/test/stubs. Without the
 * aliases no component that imports the SDK could be rendered at all. Copied from AI-DLC Studio's
 * ui/vitest.config.ts; vite.config.ts (the build) is untouched and keeps them external.
 */
const stub = (name: string) => fileURLToPath(new URL(`./src/test/stubs/${name}`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@kirocrew/app-sdk/ui', replacement: stub('app-sdk-ui.tsx') },
      { find: '@kirocrew/app-sdk', replacement: stub('app-sdk.tsx') },
      { find: 'lucide-react', replacement: stub('lucide.tsx') },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    setupFiles: ['./src/test/setup.ts'],
    globals: false,
    restoreMocks: true,
    // the video team's board (33 nodes, 31 lanes) takes a while to draw in jsdom when every file runs at once (and longer when the machine is swapping: 60 s keeps install.sh from failing on a slow run)
    testTimeout: 60_000,
  },
})
