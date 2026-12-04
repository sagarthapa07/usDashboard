import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: 'grant/:id', renderMode: RenderMode.Client },
  { path: 'sample-proposal/:id', renderMode: RenderMode.Client },
  { path: 'ebook/:id', renderMode: RenderMode.Client },
  { path: 'article/:id', renderMode: RenderMode.Client },
  { path: 'webinar/:id', renderMode: RenderMode.Client },
  { path: 'course/:id', renderMode: RenderMode.Client },
  { path: 'invoice/:id', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];