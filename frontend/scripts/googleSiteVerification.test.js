import { describe, expect, it } from 'vitest';
import { googleSiteVerification } from './googleSiteVerification.js';

const htmlTagsFor = (env) => {
  const plugin = googleSiteVerification();
  plugin.configResolved({ env });
  return plugin.transformIndexHtml();
};

describe('googleSiteVerification (Search Console, RF-25)', () => {
  it('con VITE_GOOGLE_SITE_VERIFICATION agrega la meta de verificación al <head>', () => {
    expect(htmlTagsFor({ VITE_GOOGLE_SITE_VERIFICATION: 'token-sintetico' })).toEqual([
      { tag: 'meta', attrs: { name: 'google-site-verification', content: 'token-sintetico' }, injectTo: 'head' },
    ]);
  });

  it('sin la variable no agrega nada', () => {
    expect(htmlTagsFor({})).toEqual([]);
    expect(htmlTagsFor({ VITE_GOOGLE_SITE_VERIFICATION: '' })).toEqual([]);
  });
});
