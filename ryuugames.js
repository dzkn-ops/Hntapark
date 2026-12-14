(function () {
  'use strict';

  const HOME = 'https://www.ryuugames.com';
  const description = 'RyuuGames Visual Novel & Eroge Downloads';
  const labels = ['RyuuGames', description, 'Latest Posts', 'Visual Novels', 'RPG',
    'Cannot read list', 'Invalid pagination', 'Page content empty'];
  const translations = {
    id: ['RyuuGames', 'Unduhan Visual Novel & Eroge RyuuGames', 'Postingan Terbaru', 'Visual Novel', 'RPG',
      'Gagal membaca daftar', 'Paginasi tidak valid', 'Konten halaman kosong'],
    'zh-Hans': ['RyuuGames', 'RyuuGames 视觉小说与游戏资源站', '最新发布', '视觉小说', 'RPG游戏',
      '列表解析失败', '分页解析失败', '页面内容为空'],
  };

  const feeds = [
    { key: 'latest', label: 'Latest Posts', path: '/' },
    { key: 'vn', label: 'Visual Novels', path: '/category/visual-novel/' },
    { key: 'rpg', label: 'RPG', path: '/category/rpg/' },
  ];

  const text = (node, selector) => Park.html.text(node?.querySelector(selector));

  function address(href) {
    if (!href || /[\s\\]/.test(href)) return null;
    try {
      const url = new URL(href, HOME + '/');
      if (url.origin === HOME) return url;
    } catch (_) {}
    return null;
  }

  function slugFromHref(href) {
    const url = address(href);
    if (!url) return '';
    const slug = url.pathname.replace(/^\/|\/$/g, '');
    if (!slug || slug.startsWith('page/') || slug.startsWith('category/') || slug.startsWith('tag/')) return '';
    return slug;
  }

  function identify(value) {
    const input = String(value || '').trim();
    if (input.startsWith('ryuu-')) return input.slice(5);
    const slug = slugFromHref(input);
    if (slug) return slug;
    if (/^[a-zA-Z0-9._-]+$/.test(input)) return input;
    throw Park.error('NOT_FOUND', 'Invalid game slug');
  }

  async function read(source, path) {
    const url = address(path);
    if (!url) throw Park.error('BLOCKED', 'Invalid URL');
    const response = await source.http.request({
      url: url.href,
      origin: HOME,
      headers: { Referer: HOME + '/' },
      timeout: 18000,
    });
    const html = response.body || '';
    if (response.headers['cf-mitigated'] === 'challenge' || /_cf_chl_opt\s*=|<title>Just a moment/i.test(html.slice(0, 65536))) {
      throw Park.error('CONFIRM_REQUIRED', 'Cloudflare verification required', { url: HOME + '/' });
    }
    source.http.ensureOk(response);
    if (!html.trim()) throw Park.error('NETWORK', 'Empty response');
    return Park.html.parse(html);
  }

  function parseArticles(doc, page) {
    const articles = [...doc.querySelectorAll('article, .post, .item-list')];
    const items = [];
    const seen = new Set();

    for (const art of articles) {
      const link = art.querySelector('h2 a[href], h3 a[href], .entry-title a[href], .post-title a[href]');
      if (!link) continue;
      const slug = slugFromHref(link.getAttribute('href'));
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);

      const title = Park.html.text(link);
      const img = art.querySelector('img[data-src], img[src]');
      const cover = img?.getAttribute('data-src') || img?.getAttribute('src') || '';
      const category = text(art, '.cat-links a, .category a, .post-cat a') || 'Visual Novel';
      const uploaded = text(art, 'time, .entry-date, .post-date');
      const excerpt = text(art, '.entry-summary, .entry-content p, .post-excerpt');

      items.push({
        id: 'ryuu-' + slug,
        title,
        cover,
        language: 'en',
        mediaKind: 'novel',
        authors: [],
        category,
        uploaded,
        subtitle: excerpt.slice(0, 120),
        tags: [category].filter(Boolean),
      });
    }

    const nextLink = doc.querySelector('a.next, .nav-previous a, .pagination .next');
    return {
      items,
      page,
      hasNext: Boolean(nextLink),
    };
  }

  Park.register({
    key: 'ryuugames',
    name: 'RyuuGames',
    version: '0.1.0',
    minAppVersion: '0.9.2',
    type: 'novel',
    category: 'novel',
    language: 'en',
    browseLayout: 'grid',
    color: '#2B6CB0',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: HOME,
    domains: ['www.ryuugames.com', 'ryuugames.com'],
    network: {
      mode: 'native',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      },
    },
    linkPatterns: ['https?://(?:www\.)?ryuugames\.com/[^/?#\s]+/?$'],
    idPattern: '^[a-zA-Z0-9._-]+$',
    resolveLink(value) {
      return 'ryuu-' + identify(value);
    },
    defaultFeed: 'latest',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    async feed(key, { page = 1 } = {}) {
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      const p = Number(page) || 1;
      const path = p > 1 ? `${feedObj.path}page/${p}/` : feedObj.path;
      const doc = await read(this, path);
      const res = parseArticles(doc, p);
      if (!res.items.length && p === 1) throw Park.error('PARSE', 'Cannot read list');
      return res;
    },
    async search({ keyword, page = 1 }) {
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      const p = Number(page) || 1;
      const base = p > 1 ? `/page/${p}/` : '/';
      const doc = await read(this, `${base}?s=${encodeURIComponent(q)}`);
      return parseArticles(doc, p);
    },
    async detail(value) {
      const slug = identify(value);
      const path = `/${slug}/`;
      const doc = await read(this, path);
      const title = text(doc, 'h1.entry-title, h1.post-title, article h1');
      if (!title) throw Park.error('PARSE', 'Page content empty');

      const content = doc.querySelector('.entry-content, .post-content, article');
      const cover = content?.querySelector('img[data-src], img[src]')?.getAttribute('data-src')
        || content?.querySelector('img[src]')?.getAttribute('src') || '';
      const paragraphs = content ? Park.html.paragraphs(content) : [];
      const tags = [...doc.querySelectorAll('.tag-links a, .tags a, .cat-links a')].map(a => Park.html.text(a)).filter(Boolean);

      const links = content
        ? [...content.querySelectorAll('a[href]')]
            .map(a => ({ text: Park.html.text(a), href: a.getAttribute('href') || '' }))
            .filter(l => /^https?:\/\//.test(l.href) && !l.href.includes('ryuugames.com'))
        : [];

      const linkBlock = links.length
        ? '\n\n--- Download Links ---\n' + links.map(l => `${l.text || 'Download'}: ${l.href}`).join('\n')
        : '';

      return {
        id: 'ryuu-' + slug,
        title,
        url: HOME + path,
        language: 'en',
        mediaKind: 'novel',
        cover,
        authors: [],
        category: tags[0] || 'Visual Novel',
        tags,
        uploaded: text(doc, 'time, .entry-date'),
        subtitle: tags.slice(0, 3).join(' · '),
        description: paragraphs.join('\n') + linkBlock,
        chapters: [{ id: '1', title: 'Info & Download Links' }],
        related: [],
      };
    },
    async textChapter(value) {
      const info = await this.detail(value);
      return {
        title: info.title,
        paragraphs: info.description.split('\n').filter(Boolean),
      };
    },
  });

  if (typeof Park.enableUpdateSubscriptions === 'function') {
    Park.enableUpdateSubscriptions(Park.__pending, {
      dimensions: [
        { key: 'search', label: 'Search Keyword', hint: 'Visual novel title' },
      ],
    });
  }
})();
