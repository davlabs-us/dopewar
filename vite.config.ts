import { defineConfig } from 'vite';

// Relative asset paths so the build works from any folder or sub-path (nginx, GitHub Pages, a zip).
export default defineConfig({ base: './' });
