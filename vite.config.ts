import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Avoid a development-server refresh the first time a local booklet is selected.
  optimizeDeps: { include: ['pdfjs-dist/legacy/build/pdf.mjs'] },
  // iOS builds download packages that bring their own tests.
  test: { exclude: [...configDefaults.exclude, 'build/**'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/data\/anthology\/(es|ca)\.ts$/.test(id)) return 'issues-' + id.slice(-5, -3);
        },
      },
    },
  },
});
