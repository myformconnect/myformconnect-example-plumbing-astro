import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://northshoreplumbing.example',
  output: 'static',
  integrations: [sitemap()],
  image: {
    responsiveStyles: true,
  },
});
