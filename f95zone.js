(function () {
  'use strict';

  const HOME = 'https://f95zone.to';
  const number = /^[1-9]\d{0,11}$/;
  const description = 'F95zone adult games and visual novels portal';
  const labels = ['F95zone', description, 'Latest Updates', 'Popular', 'Most Viewed', 'Newest', 'Rating',
    'Cannot read list', 'Invalid pagination', 'Post content empty or restricted'];
  const translations = {
    id: ['F95zone', 'Portal game dewasa dan visual novel F95zone', 'Pembaruan Terbaru', 'Populer', 'Paling Banyak Dilihat', 'Terbaru', 'Rating',
      'Gagal membaca daftar', 'Paginasi tidak valid', 'Konten postingan kosong atau dibatasi'],
    'zh-Hans': ['F95zone', 'F95zone 成人游戏与视觉小说社区', '最新更新', '热门', '最多浏览', '最新发布', '评分最高',
      '列表解析失败', '分页解析失败', '内容为空或需要登录'],
  };

  const feeds = [
    { key: 'latest', label: 'Latest Updates', sort: 'date' },
    { key: 'popular', label: 'Popular', sort: 'likes' },
    { key: 'views', label: 'Most Viewed', sort: 'views' },
    { key: 'newest', label: 'Newest', sort: 'new' },
    { key: 'rating', label: 'Rating', sort: 'rating' },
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

  function threadId(href) {
    const url = address(href);
    if (!url) return '';
    const match = url.pathname.match(/^\/threads\/(?:[^/]+\.)?([1-9]\d{0,11})(?:\/|$)/);
    return match ? match[1] : '';
  }

  function identify(value) {
    const input = String(value || '').trim();
    if (number.test(input)) return input;
    if (input.startsWith('f95-')) {
      const id = input.slice(4);
      if (number.test(id)) return id;
    }
    const id = threadId(input);
    if (id) return id;
    throw Park.error('NOT_FOUND', 'Invalid thread ID');
  }

  async function request(source, url, options = {}) {
    const response = await source.http.request({
      url,
      origin: HOME,
      timeout: 20000,
      headers: {
        'Accept': 'application/json, text/html;q=0.9,*/*;q=0.8',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': HOME + '/',
        ...(options.headers || {}),
      },
      ...options,
    });
    const body = response.body || '';
    if (response.headers['cf-mitigated'] === 'challenge' || /_cf_chl_opt\s*=|<title>Just a moment/i.test(body.slice(0, 65536))) {
      throw Park.error('CONFIRM_REQUIRED', 'Cloudflare verification required', { url: HOME + '/' });
    }
    if (response.status === 401 || response.status === 403 || /You must be logged in to do that/i.test(body)) {
      throw Park.error('LOGIN_REQUIRED', 'Login required on F95zone', { url: HOME + '/login/' });
    }
    source.http.ensureOk(response);
    return response;
  }

  function mapTile(row) {
    const id = String(row.thread_id || '');
    if (!id) return null;
    const tags = Array.isArray(row.tags) ? row.tags.map(t => typeof t === 'string' ? t : t.name).filter(Boolean) : [];
    const prefixes = Array.isArray(row.prefixes) ? row.prefixes.map(p => typeof p === 'string' ? p : p.name).filter(Boolean) : [];
    return {
      id: 'f95-' + id,
      title: String(row.title || 'Untitled').trim(),
      cover: row.cover || (Array.isArray(row.screens) && row.screens[0]) || '',
      language: 'en',
      mediaKind: 'novel',
      authors: row.creator ? [String(row.creator)] : [],
      category: prefixes[0] || 'Game',
      badge: row.version ? String(row.version) : (prefixes[1] || ''),
      subtitle: [row.version, row.likes ? `♥ ${row.likes}` : '', row.rating ? `★ ${row.rating}` : ''].filter(Boolean).join(' · '),
      uploaded: row.date || '',
      tags: [...prefixes, ...tags],
    };
  }

  async function fetchApiList(source, params) {
    const query = new URLSearchParams({ cmd: 'list', cat: 'games', ...params });
    const res = await request(source, `${HOME}/sam/latest_alpha/latest_data.php?${query.toString()}`);
    let data;
    try {
      data = JSON.parse(res.body);
    } catch (_) {
      throw Park.error('PARSE', 'Cannot read list');
    }
    const list = data?.msg?.data || data?.data || [];
    const pagination = data?.msg?.pagination || data?.pagination || {};
    if (!Array.isArray(list)) throw Park.error('PARSE', 'Cannot read list');
    const page = Number(pagination.page || params.page || 1);
    const totalPages = Number(pagination.total || page);
    return {
      items: list.map(mapTile).filter(Boolean),
      page,
      totalPages,
      hasNext: page < totalPages,
    };
  }

  Park.register({
    key: 'f95zone',
    name: 'F95zone',
    version: '0.1.0',
    minAppVersion: '0.9.2',
    type: 'novel',
    category: 'novel',
    language: 'en',
    browseLayout: 'grid',
    color: '#BA2B2B',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: HOME,
    domains: ['f95zone.to'],
    network: {
      mode: 'native',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      },
    },
    linkPatterns: ['https?://f95zone\.to/threads/(?:[^/]+\.)?[1-9]\d{0,11}(?:/|$)'],
    idPattern: '^[1-9]\d{0,11}$',
    resolveLink(value) {
      return 'f95-' + identify(value);
    },
    defaultFeed: 'latest',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    searchFilters: [
      { key: 'sort', label: 'Sort', type: 'select', default: 'date', values: [
        { value: 'date', label: 'Latest Updates' },
        { value: 'likes', label: 'Popular' },
        { value: 'views', label: 'Most Viewed' },
        { value: 'rating', label: 'Rating' },
      ]},
    ],
    async feed(key, { page = 1 } = {}) {
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      return fetchApiList(this, { sort: feedObj.sort, page: String(page), rows: '30' });
    },
    async search({ keyword, page = 1, filters = {} }) {
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      return fetchApiList(this, {
        search: q,
        sort: filters.sort || 'date',
        page: String(page),
        rows: '30',
      });
    },
    async detail(value) {
      const id = identify(value);
      const url = `${HOME}/threads/${id}/`;
      const res = await request(this, url);
      const doc = Park.html.parse(res.body);
      const titleEl = doc.querySelector('h1.p-title-value');
      if (!titleEl) throw Park.error('PARSE', 'Post content empty or restricted');
      const badges = [...titleEl.querySelectorAll('.label')].map(el => Park.html.text(el)).filter(Boolean);
      for (const b of titleEl.querySelectorAll('.label')) b.remove();
      const title = Park.html.text(titleEl);
      const firstPost = doc.querySelector('article.message--post .bbWrapper');
      if (!firstPost) throw Park.error('PARSE', 'Post content empty or restricted');
      const cover = firstPost.querySelector('img[src]')?.getAttribute('src') || '';
      const paragraphs = Park.html.paragraphs(firstPost);
      const tags = [...doc.querySelectorAll('.js-tagList .tagItem')].map(el => Park.html.text(el)).filter(Boolean);
      const links = [...firstPost.querySelectorAll('a[href]')]
        .map(a => ({ text: Park.html.text(a), href: a.getAttribute('href') || '' }))
        .filter(l => /^https?:\/\//.test(l.href) && !l.href.includes('f95zone.to'));

      const linkSection = links.length
        ? '\n\n--- Download / External Links ---\n' + links.slice(0, 25).map(l => `${l.text || 'Link'}: ${l.href}`).join('\n')
        : '';

      return {
        id: 'f95-' + id,
        title,
        url,
        language: 'en',
        mediaKind: 'novel',
        cover: cover.startsWith('//') ? 'https:' + cover : cover,
        authors: [text(doc, 'article.message--post .message-name') || 'F95zone'].filter(Boolean),
        category: badges[0] || 'Game',
        badge: badges.slice(1).join(' · '),
        tags,
        uploaded: doc.querySelector('article.message--post time')?.getAttribute('datetime') || '',
        subtitle: badges.join(' · '),
        description: paragraphs.slice(0, 15).join('\n') + linkSection,
        chapters: [{ id: '1', title: 'Overview & Download Links' }],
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
        { key: 'work', label: 'Thread Updates', hint: 'Thread ID or URL' },
        { key: 'search', label: 'Search Keyword', hint: 'Game title or tag' },
      ],
    });
  }
})();
