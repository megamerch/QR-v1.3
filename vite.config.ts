import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'html-transform',
      transformIndexHtml(html) {
        return html
          .replace(/__VITE_SUPABASE_URL__/g, process.env.VITE_SUPABASE_URL || 'NOT_SET')
          .replace(/__VITE_SUPABASE_ANON_KEY__/g, process.env.VITE_SUPABASE_ANON_KEY || 'NOT_SET');
      },
    },
  ],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
