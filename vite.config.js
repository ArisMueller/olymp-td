import { defineConfig } from 'vite';

// base './' sorgt dafür, dass das Spiel auch unter einem Unterordner-Link
// (z. B. GitHub Pages) seine Dateien findet.
export default defineConfig({
  base: './',
  server: {
    // Eigene Adresse für dieses Projekt: http://127.0.0.1:5180
    // (eigener Anschluss, damit es sich nicht mit anderen Projekten auf 5173 vermischt;
    // 127.0.0.1 statt «localhost», damit jeder Browser sie sicher findet).
    host: '127.0.0.1',
    port: 5180,
    strictPort: true,
  },
  build: {
    // Phaser allein ist schon etwa 1,4 MB gross; das ist normal, keine Warnung nötig.
    chunkSizeWarningLimit: 2000,
  },
});
