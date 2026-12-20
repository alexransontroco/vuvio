import { createServer } from 'vite';

const root = '/Users/alexandreranson/Desktop/vuvio-admin-v2';
process.chdir(root);
const server = await createServer({
  root,
  configFile: `${root}/vite.config.js`,
  cacheDir: `${root}/.vite-cache-admin-v2-recovery`,
  resolve: { preserveSymlinks: true },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'firebase/app', 'firebase/auth', 'firebase/firestore'],
  },
  server: { host: process.env.ADMIN_V2_HOST || '127.0.0.1', port: 5191, strictPort: true, https: false },
});
await server.listen();
server.printUrls();
