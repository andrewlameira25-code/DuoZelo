import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DuoZelo — Gestão Financeira para Casais',
    short_name: 'DuoZelo',
    description:
      'Enxerguem o todo, dividam com justiça e combinem o futuro juntos.',
    start_url: '/app',
    display: 'standalone',
    background_color: '#faf9f6',
    theme_color: '#047857',
    lang: 'pt-BR',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
