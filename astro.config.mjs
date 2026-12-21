import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { satteri } from '@astrojs/markdown-satteri';
import { keycaps } from './src/lib/keycaps.mjs';

const apps = [
  ['ArtCraft Studio', 'artcraft-studio'], ['PhotoCraft', 'photocraft'],
  ['VectorCraft', 'vectorcraft'], ['FilmCraft', 'filmcraft'], ['LightCraft', 'lightcraft'],
  ['PdfCraft', 'pdfcraft'], ['EffectCraft', 'effectcraft'], ['AniCraft', 'anicraft'], ['DesignCraft', 'designcraft'],
  ['FigCraft', 'figcraft'], ['TextureCraft', 'texturecraft'], ['MaterialCraft', 'materialcraft'],
  ['StencilCraft', 'stencilcraft'], ['FontCraft', 'fontcraft'], ['WordCraft', 'wordcraft'], ['SoundCraft', 'soundcraft'], ['LoopCraft', 'loopcraft'], ['DeckCraft', 'deckcraft'],
  ['CADCraft', 'cadcraft'], ['GridCraft', 'gridcraft'], ['Craft Anything', 'craft-anything'],
  ['SolidCraft', 'solidcraft'], ['MailCraft', 'mailcraft'], ['Connect an AI assistant', 'connect-ai'],
];

export default defineConfig({
  site: 'https://craft.wiki',
  markdown: { processor: satteri({ hastPlugins: [keycaps] }) },
  redirects: { '/apps/wordcraft/zotero/': '/apps/wordcraft/citations/' },
  integrations: [starlight({
    title: 'Craft Wiki',
    // Starlight's default, /favicon.svg, isn't in public/, so every page linked a missing icon.
    favicon: '/assets/apps/artcraft-studio.svg',
    customCss: ['./src/styles/custom.css', './src/styles/keys.css'],
    routeMiddleware: './src/routeData.mjs',
    components: { Head: './src/components/WikiHead.astro', Header: './src/components/WikiHeader.astro', Sidebar: './src/components/WikiSidebar.astro', PageTitle: './src/components/WikiPageTitle.astro', ThemeProvider: './src/components/WikiThemeProvider.astro', Footer: './src/components/WikiFooter.astro' },
    sidebar: [
      { label: 'Home', link: '/' },
      { label: 'Edit wiki', link: '/admin/' },
      ...apps.map(([label, slug]) => ({ label, collapsed: true, items: [{ autogenerate: { directory: `apps/${slug}` } }] })),
    ],
  })],
});
