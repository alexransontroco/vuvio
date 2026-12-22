import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const isDiagBuild = process.env.VITE_DIAG_BUILD === '1';
const disableCopyPublic = process.env.VITE_DISABLE_COPY_PUBLIC === '1';
const forceDevHttp = process.env.VITE_DEV_HTTP === '1';

const excludedPublicPatterns = [
  /\.DS_Store$/i,
  /^splash-test\.html$/i,
  /^assets\/audio\//i,
  /^assets\/mockups\//i,           // live-mockup loops — served from Firebase Storage in prod
  /^assets\/videos\/mockups\//i,   // full-length demo clips — served from Firebase Storage in prod
  /^assets\/ChatGPT Image /i,
  /^assets\/videos\/ChatGPT Image /i,
  /^assets\/videos\/mockups\/Serrasolses_Brothers__Rio_Claro_100_GoPro_2022__HDs84SRy7i0__clip\.mp4$/i,
  /^assets\/videos\/JVKE - GOLDEN HOUR at golden hour in DUBAI .+\.mp4$/i,
  /^assets\/videos\/POV You're A Pro Drummer At A MASSIVE Festival - Drum Beats Online \(720p\)\.mp4$/i,
  /^assets\/videos\/drummerpovlivemetal\.mov$/i,
  /^assets\/videos\/landing-loop-mobile\.mp4$/i,
  /^assets\/videos\/landing-verti\.mp4$/i,
  /^assets\/videos\/povguitarsololive\.mp4$/i,
  /^assets\/videos\/povpianodubai\.mov$/i,
  /^assets\/videos\/.*\.(mov|webm)$/i,
  /^assets\/audio\/.*\.(wav|mp3|m4a)$/i,
  // pexels demo clips + covers — served from Firebase Storage in prod
  /^assets\/videos\/biking\.mp4$/i,
  /^assets\/videos\/biking-cover\.jpg$/i,
  /^assets\/videos\/chef-paris\.mp4$/i,
  /^assets\/videos\/11963745-uhd_2160_3840_60fps/i,
  /^assets\/videos\/12130364_2160_3840_30fps/i,
  /^assets\/videos\/12339859_2160_3840_60fps/i,
  /^assets\/videos\/15794531_1440_2560_24fps/i,
  /^assets\/videos\/16232606_2160_3840_30fps/i,
  /^assets\/videos\/16317498_2160_3840_30fps/i,
  /^assets\/videos\/16352747_1080_1920_30fps/i,
  /^assets\/videos\/20667540-uhd_2160_3840_60fps/i,
  /^assets\/videos\/8678453-hd_1080_1920_30fps/i,
  // unused landing videos
  /^assets\/videos\/landing-intro\.mp4$/i,
  /^assets\/videos\/looped-4x-0\.4s-crossfade\.mp4$/i,
  // stray demo clip at public/assets root
  /^assets\/firefighter-goproraw\.mp4$/i,
];

function copyProductionPublicAssets() {
  return {
    name: 'copy-production-public-assets',
    apply: 'build',
    writeBundle() {
      if (disableCopyPublic) return;
      const publicRoot = 'public';
      const outputRoot = 'dist';
      if (!existsSync(publicRoot)) return;
      console.time('copy-production-public-assets');
      try {
        copyAllowedPublicFiles(publicRoot, outputRoot);
      } finally {
        console.timeEnd('copy-production-public-assets');
      }
    },
  };
}

function copyAllowedPublicFiles(publicRoot, outputRoot, currentDir = publicRoot) {
  readdirSync(currentDir).forEach((entry) => {
    const sourcePath = join(currentDir, entry);
    const stats = statSync(sourcePath);
    if (stats.isDirectory()) {
      copyAllowedPublicFiles(publicRoot, outputRoot, sourcePath);
      return;
    }

    const publicPath = relative(publicRoot, sourcePath).replaceAll('\\', '/');
    if (excludedPublicPatterns.some((pattern) => pattern.test(publicPath))) return;

    const destinationPath = join(outputRoot, publicPath);
    mkdirSync(dirname(destinationPath), { recursive: true });
    copyFileSync(sourcePath, destinationPath);
  });
}

export default defineConfig(({ command, mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const useFirebaseEmulators = env.VITE_USE_FIREBASE_EMULATORS === 'true';
  const useLanEmulatorProxy = useFirebaseEmulators && env.VITE_MOBILE_LAN_EMULATORS === 'true';
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || (useFirebaseEmulators ? 'http://127.0.0.1:5001' : 'https://api-4clo52m3sq-ew.a.run.app');
  const useLocalFunctionsProxy = apiProxyTarget.includes('127.0.0.1:5001') || apiProxyTarget.includes('localhost:5001') || (useFirebaseEmulators && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(apiProxyTarget));
  const localFunctionsProject = useFirebaseEmulators ? (env.VITE_FIREBASE_EMULATOR_PROJECT_ID || 'demo-vuvio-e2e') : 'vuvio-bf328';
  if (useFirebaseEmulators && localFunctionsProject !== 'demo-vuvio-local') {
    throw new Error(`[local-egress-guard] Refusing dev server: expected emulator project demo-vuvio-local, got ${localFunctionsProject}`);
  }
  if (useFirebaseEmulators && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(apiProxyTarget)) {
    throw new Error(`[local-egress-guard] Refusing remote API target while Firebase emulators are enabled: ${new URL(apiProxyTarget).origin}`);
  }
  return ({
  publicDir: command === 'serve' ? 'public' : false,
  plugins: [react(), copyProductionPublicAssets()],
  esbuild: command === 'build' && !isDiagBuild ? { drop: ['console', 'debugger'] } : undefined,
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    https: !forceDevHttp && existsSync('certs/cert.pem') ? {
      key: readFileSync('certs/key.pem'),
      cert: readFileSync('certs/cert.pem'),
    } : undefined,
    proxy: {
      ...(useLanEmulatorProxy ? {
        '/identitytoolkit.googleapis.com': { target: `http://127.0.0.1:${env.VITE_FIREBASE_AUTH_EMULATOR_PORT || 9099}`, changeOrigin: true },
        '/securetoken.googleapis.com': { target: `http://127.0.0.1:${env.VITE_FIREBASE_AUTH_EMULATOR_PORT || 9099}`, changeOrigin: true },
        '/emulator/auth': { target: `http://127.0.0.1:${env.VITE_FIREBASE_AUTH_EMULATOR_PORT || 9099}`, changeOrigin: true },
        '/google.firestore.v1.Firestore': { target: `http://127.0.0.1:${env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT || 8080}`, changeOrigin: true, ws: true },
        '/v1/projects': { target: `http://127.0.0.1:${env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT || 8080}`, changeOrigin: true },
        '/__firebase_storage': {
          target: `http://127.0.0.1:${env.VITE_FIREBASE_STORAGE_EMULATOR_PORT || 9199}`,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/__firebase_storage/, ''),
        },
        '/__firebase_functions': {
          target: `http://127.0.0.1:${env.VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT || 5001}`,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/__firebase_functions/, ''),
        },
      } : {}),
      '/api/waitlist': {
        target: useFirebaseEmulators ? apiProxyTarget : 'https://europe-west1-vuvio-bf328.cloudfunctions.net',
        changeOrigin: true,
        rewrite: (path) => useFirebaseEmulators
          ? `/${localFunctionsProject}/europe-west1/waitlist${path.replace(/^\/api\/waitlist/, '')}`
          : path.replace(/^\/api\/waitlist/, '/waitlist'),
      },
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true,
        rewrite: (path) => useLocalFunctionsProxy
          ? `/${localFunctionsProject}/europe-west1${path}`
          : path.replace(/^\/api\/?/, '/'),
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@zip.js/zip.js/lib/zip-no-worker.js': '@zip.js/zip.js',
    },
  },
  optimizeDeps: {
    exclude: ['cesium'],
  },
  build: {
    minify: isDiagBuild ? false : 'esbuild',
    sourcemap: isDiagBuild ? false : undefined,
    reportCompressedSize: isDiagBuild ? false : undefined,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          icons: ['lucide-react'],
          maps: ['maplibre-gl'],
        },
      },
    },
  },
  });
});
