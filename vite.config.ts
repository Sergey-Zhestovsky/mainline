/// <reference types="vitest/config" />

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { thirdPartyLicenses } from './scripts/third-party-licenses';
import { SOURCE_URL, THIRD_PARTY_LICENSES_URL } from './src/utils/source-links';

// The Latin subsets cover all Latin text, every weight included (variable fonts).
const PRELOAD_FONTS = [
  '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  '@fontsource-variable/lora/files/lora-latin-wght-normal.woff2',
];

// Adds <link rel="preload"> for PRELOAD_FONTS, so the browser fetches them alongside the JS
// instead of after the CSS is applied. The href must match the URL the CSS requests, or the font
// downloads twice. That URL is the hashed file in a build and the real .pnpm/… path in dev.
function preloadFonts(): Plugin {
  const require = createRequire(import.meta.url);
  let root = '';
  let base = '/';
  let assetsDir = 'assets';

  return {
    name: 'mainline:preload-fonts',
    configResolved(config) {
      root = config.root;
      base = config.base;
      assetsDir = config.build.assetsDir;
    },
    transformIndexHtml(_html, ctx) {
      return PRELOAD_FONTS.map((specifier) => {
        const file = require.resolve(specifier);
        let href: string;

        if (ctx.bundle) {
          const name = path.basename(file, '.woff2');
          const pattern = new RegExp(`^${assetsDir}/${name}-[\\w-]+\\.woff2$`);
          const asset = Object.values(ctx.bundle).find((output) => {
            return output.type === 'asset' && pattern.test(output.fileName);
          });

          if (!asset) {
            throw new Error(`preloadFonts: ${specifier} is not in the bundle`);
          }

          href = base + asset.fileName;
        } else {
          href = base + path.relative(root, file).split(path.sep).join('/');
        }

        return {
          tag: 'link',
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: true },
          injectTo: 'head-prepend',
        };
      });
    },
  };
}

const packageJson = JSON.parse(
  fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string };

/**
 * Reads the short hash of the commit the app is built from, so a bug report names the exact code.
 * Gives "unknown" outside a git checkout.
 */
const readCommit = () => {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
};

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
    __APP_COMMIT__: JSON.stringify(readCommit()),
  },
  plugins: [
    // Must come before the React plugin.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    preloadFonts(),
    thirdPartyLicenses({
      root: fileURLToPath(new URL('.', import.meta.url)),
      sourceUrl: SOURCE_URL,
      urlPath: THIRD_PARTY_LICENSES_URL,
    }),
    VitePWA({
      // A new version takes over open tabs at once. src/service-worker.ts registers the worker and
      // reloads the page then. As it imports the plugin's register module, the plugin injects none.
      registerType: 'autoUpdate',
      // Icons are precached by globPatterns below; don't add them a second time.
      includeManifestIcons: false,
      manifest: {
        // Keeps the installed app the same app if start_url ever changes.
        id: '/',
        name: 'Mainline',
        short_name: 'Mainline',
        description: 'Drill the chess openings from your own PGN repertoire.',
        theme_color: '#13110f',
        // Matches the icon's own background (design "surface"), so the splash screen shows no edge.
        background_color: '#1e1a17',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'mainline-icon-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'mainline-icon-512x512.png', sizes: '512x512', type: 'image/png' },
          // The mark sits inside the safe zone, so the same file works when Android crops it.
          {
            src: 'mainline-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,mp3,txt}'],
        navigateFallback: 'index.html',
        // Opening the license notices in a new tab is a navigation. Without this, the service
        // worker could answer it with the app's index.html, which shows the 404 page.
        navigateFallbackDenylist: [
          new RegExp(`^${THIRD_PARTY_LICENSES_URL.replaceAll('.', '\\.')}$`),
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  worker: { format: 'es' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
