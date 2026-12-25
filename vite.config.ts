import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(async ({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const pickEnv = (viteKey: string, plainKey: string, fallback: string) =>
    (env[viteKey] || env[plainKey] || '').trim() || fallback;

  const faviconUrl = (env.VITE_FAVICON_URL || env.FAVICON_URL || '').trim();
  const faviconIcoUrl = (env.VITE_FAVICON_ICO_URL || env.FAVICON_ICO_URL || faviconUrl).trim();
  const favicon32Url = (env.VITE_FAVICON_32_URL || env.FAVICON_32_URL || faviconUrl).trim();
  const favicon64Url = (env.VITE_FAVICON_64_URL || env.FAVICON_64_URL || faviconUrl).trim();
  const appleTouchUrl = (env.VITE_APPLE_TOUCH_ICON_URL || env.APPLE_TOUCH_ICON_URL || '').trim();
  const pwaIcon192 = pickEnv('VITE_PWA_ICON_192_URL', 'PWA_ICON_192_URL', '/pwa-192x192.png');
  const pwaIcon512 = pickEnv('VITE_PWA_ICON_512_URL', 'PWA_ICON_512_URL', '/pwa-512x512.png');
  const pwaIconMaskable512 =
    (env.VITE_PWA_ICON_MASKABLE_512_URL || env.PWA_ICON_MASKABLE_512_URL || '').trim() ||
    (env.VITE_PWA_ICON_512_URL || env.PWA_ICON_512_URL || '').trim() ||
    '/pwa-maskable-512x512.png';
  const ogImageUrl =
    (env.VITE_PWA_ICON_512_URL || env.PWA_ICON_512_URL || '').trim() ||
    (env.VITE_APP_ICON_URL || env.APP_ICON_URL || '').trim() ||
    (env.VITE_BRAND_LOGO_URL || env.BRAND_LOGO_URL || '').trim();

  return {
    base: '/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'maidanlive-env-head-assets',
        transformIndexHtml(html: string) {
          const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
          let out = html;
          if (faviconIcoUrl) out = out.replace('href="/favicon.ico"', `href="${esc(faviconIcoUrl)}"`);
          if (favicon32Url) out = out.replace('href="/favicon-32.png"', `href="${esc(favicon32Url)}"`);
          if (favicon64Url) out = out.replace('href="/favicon-64.png"', `href="${esc(favicon64Url)}"`);
          if (faviconUrl) out = out.replace('href="/favicon.png"', `href="${esc(faviconUrl)}"`);
          if (appleTouchUrl) {
            out = out.replace('href="/apple-touch-icon.png"', `href="${esc(appleTouchUrl)}"`);
          }
          if (ogImageUrl) out = out.replace('content="/pwa-512x512.png"', `content="${esc(ogImageUrl)}"`);
          return out;
        },
      },
      ...(command === 'build'
        ? [
            (await import('vite-plugin-pwa')).VitePWA({
              registerType: 'autoUpdate',
              injectRegister: false,
              devOptions: {
                enabled: false,
                type: 'module',
              },
              includeAssets: [
                'favicon.ico',
                'favicon.png',
                'favicon-32.png',
                'favicon-64.png',
                'apple-touch-icon.png',
                'pwa-192x192.png',
                'pwa-512x512.png',
                'pwa-maskable-512x512.png',
                'splash-players.webp',
                'splash-players-opt.jpg',
                'splash-players-bg.webp',
                'brand-logo-white-sm.webp',
                'brand-logo-white-sm.png',
                'brand-logo-white.png',
                'auth-athletes.webp',
                'auth-athletes.jpg',
                'live-broadcasts-hero.webp',
                'live-broadcasts-hero.jpg',
                'push-sw.js',
              ],
              manifest: {
                id: '/',
                name: 'MaidanLive — Live Sports & Scoreboards',
                short_name: 'MaidanLive',
                description:
                  'Grassroots Indian sports tournament management, real-time multi-sport scoreboards, and dual-provider live streaming.',
                theme_color: '#070D1A',
                background_color: '#070D1A',
                display: 'standalone',
                orientation: 'any',
                scope: '/',
                start_url: '/',
                icons: [
                  {
                    src: pwaIcon192,
                    sizes: '192x192',
                    type: 'image/png',
                  },
                  {
                    src: pwaIcon512,
                    sizes: '512x512',
                    type: 'image/png',
                  },
                  {
                    src: pwaIconMaskable512,
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                ],
              },
              workbox: {
                maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
                cleanupOutdatedCaches: true,
                clientsClaim: true,
                skipWaiting: true,
                importScripts: ['/push-sw.js'],
                globPatterns: ['**/*.{js,css,ico,png,svg,woff2}'],
                navigateFallback: null,
                runtimeCaching: [
                  {
                    urlPattern: ({ request, url }) =>
                      request.mode === 'navigate' &&
                      !url.pathname.startsWith('/api/') &&
                      !url.pathname.startsWith('/socket.io/') &&
                      !url.pathname.startsWith('/broadcast/overlay/view/'),
                    handler: 'NetworkFirst',
                    options: {
                      cacheName: 'html-pages',
                      networkTimeoutSeconds: 3,
                      cacheableResponse: { statuses: [200] },
                    },
                  },
                  {
                    urlPattern: /^https:\/\/res\.cloudinary\.com\/.*/i,
                    handler: 'StaleWhileRevalidate',
                    options: {
                      cacheName: 'cloudinary-images',
                      cacheableResponse: { statuses: [0, 200] },
                      expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 14 },
                    },
                  },
                  {
                    urlPattern: /\/api\/community\/media\/files\/.*/i,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'community-media-files',
                      cacheableResponse: { statuses: [200] },
                      expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
                    },
                  },
                  {
                    urlPattern: /\/api\/media\/public\/.*/i,
                    handler: 'StaleWhileRevalidate',
                    options: {
                      cacheName: 'public-stored-media',
                      cacheableResponse: { statuses: [0, 200] },
                      expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 7 },
                    },
                  },
                  {
                    urlPattern: /\/api\/.*/i,
                    handler: 'NetworkOnly',
                  },
                  {
                    urlPattern: /\/socket\.io\/.*/i,
                    handler: 'NetworkOnly',
                  },
                  {
                    urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'google-fonts-css',
                      expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
                    },
                  },
                  {
                    urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'google-fonts-webfonts',
                      expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
                    },
                  },
                ],
              },
            }),
          ]
        : [
            {
              name: 'maidanlive-dev-pwa-stub',
              resolveId(id: string) {
                if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
                return undefined;
              },
              load(id: string) {
                if (id === '\0virtual:pwa-register') {
                  return 'export function registerSW() { return () => Promise.resolve(); }';
                }
                return undefined;
              },
            },
          ]),
    ],
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router/') ||
              id.includes('node_modules/react-router-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/hls.js') || id.includes('node_modules/socket.io-client')) {
              return 'media-vendor';
            }
            if (id.includes('node_modules/recharts') || id.includes('node_modules/motion')) {
              return 'ui-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons-vendor';
            }
            if (id.includes('node_modules/@firebase')) {
              return 'auth-vendor';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    optimizeDeps: {
      entries: ['index.html'],
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-router-dom',
      ],
    },
    server: {
      host: '0.0.0.0',
      port: Number(env.PORT) || 3000,
      strictPort: true,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      ws: process.env.DISABLE_HMR === 'true' ? (false as const) : undefined,
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: [
                '**/android/**',
                '**/desktop/**',
                '**/docs/**',
                '**/deploy/**',
                '**/dist/**',
                '**/server/**',
                '**/backend/**',
                '**/.aistudio/**',
                '**/.git/**',
                '**/data/**',
                '**/.data/**',
                '**/node_modules/**',
                '**/public/**',
              ],
            },
    },
  };
});
