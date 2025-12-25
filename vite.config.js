import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    
    cssCodeSplit: true,
    sourcemap: false,
    minify: 'terser',
    
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info'],
        passes: 2,
      },
    },
    
    chunkSizeWarningLimit: 500,
    
    rollupOptions: {
      output: {
        chunkFileNames: 'assets/chunk-[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
        
        manualChunks(id) {
          if (id.endsWith('.json')) {
            const pathParts = id.split('/');
            const filename = pathParts[pathParts.length - 1].replace('.json', '');
            return `json-${filename}`;
          }
          
          if (id.includes('node_modules')) {
            if (id.includes('@react-pdf-viewer')) {
              return 'vendor-pdf';
            }
            
            if (id.includes('pdfjs-dist')) {
              return 'vendor-pdfjs';
            }
            
            if (id.includes('jszip')) {
              return 'vendor-jszip';
            }
            
            if (id.includes('react') || 
                id.includes('react-dom') || 
                id.includes('react-router-dom') ||
                id.includes('scheduler')) {
              return 'vendor-react-core';
            }
            
            if (id.includes('@heroicons/react') || id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            
            if (id.includes('fuse.js')) {
              return 'vendor-search';
            }
            
            if (id.includes('sonner')) {
              return 'vendor-ui';
            }
            
            if (id.includes('tailwindcss')) {
              return 'vendor-styles';
            }
            
          }
          
          return undefined;
        },
      },
    },
  },
  
})