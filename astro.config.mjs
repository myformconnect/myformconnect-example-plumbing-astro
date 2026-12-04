import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://northshoreplumbing.vercel.app',
  output: 'static',
  integrations: [sitemap()],
  image: {
    responsiveStyles: true,
  },
});
