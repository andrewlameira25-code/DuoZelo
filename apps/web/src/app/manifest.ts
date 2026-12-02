import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DuoZelo — Gestão Financeira para Casais',
    short_name: 'DuoZelo',
    description:
      'Enxerguem o todo, dividam com justiça e combinem o futuro juntos.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf9f6',
    theme_color: '#047857',
    lang: 'pt-BR',
  };
}
