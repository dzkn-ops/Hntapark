(function () {
  'use strict';

  const HOME = 'https://www.tokyomotion.net';
  const number = /^[1-9]\d{0,11}$/;
  const description = 'TokyoMotion Video Streaming & Search';
  const labels = ['TokyoMotion', description, 'Recent Videos', 'Most Viewed', 'Top Rated', 'Most Favorited',
    'Cannot read list', 'Video stream not found'];
  const translations = {
    id: ['TokyoMotion', 'Streaming & Pencarian Video TokyoMotion', 'Video Terbaru', 'Paling Banyak Dilihat', 'Rating Tertinggi', 'Paling Difavoritkan',
      'Gagal membaca daftar', 'Aliran video tidak ditemukan'],
    'zh-Hans': ['TokyoMotion', 'TokyoMotion 在线视频浏览与搜索', '最新视频', '最多观看', '最高评分', '最多收藏',
      '列表解析失败', '未找到视频流地址'],
  };

  const feeds = [
    { key: 'recent', label: 'Recent Videos', order: 'mr' },
    { key: 'viewed', label: 'Most Viewed', order: 'mv' },
    { key: 'rated', label: 'Top Rated', order: 'tr' },
    { key: 'favorited', label: 'Most Favorited', order: 'tf' },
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

  function videoId(href) {
    const url = address(href);
    if (!url) return '';
    const match = url.pathname.match(/^\/video\/([1-9]\d{0,11})(?:\/|$)/);
    return match ? match[1] : '';
  }

  function identify(value) {
    const input = String(value || '').trim();
    if (number.test(input)) return input;
    if (input.startsWith('tm-')) {
      const id = input.slice(3);
      if (number.test(id)) return id;
    }
    const id = videoId(input);
    if (id) return id;
    throw Park.error('NOT_FOUND', 'Invalid video ID');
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
      throw Park.error('CONFIRM_REQUIRED', 'Verification required', { url: HOME + '/' });
    }
    source.http.ensureOk(response);
    if (!html.trim()) throw Park.error('NETWORK', 'Empty response');
    return { doc: Park.html.parse(html), html };
  }

  function parseVideos(doc, page) {
    const cards = [...doc.querySelectorAll('.well, .video-item, [class*="col-"] a[href*="/video/"]')];
    const items = [];
    const seen = new Set();

    for (const card of cards) {
      const link = card.matches?.('a[href]') ? card : card.querySelector('a[href*="/video/"]');
      if (!link) continue;
      const id = videoId(link.getAttribute('href'));
      if (!id || seen.has(id)) continue;
      seen.add(id);

      const container = card.matches?.('a[href]') ? (card.closest('.well, .col-sm-6, .col-md-4, .col-xs-6') || card) : card;
      const img = container.querySelector('img[data-src], img[src]');
      let cover = img?.getAttribute('data-src') || img?.getAttribute('src') || '';
      if (cover.startsWith('//')) cover = 'https:' + cover;

      const title = img?.getAttribute('alt')?.trim()
        || text(container, '.video-title, .title, h4, h5')
        || Park.html.text(link);
      if (!title) continue;

      const duration = text(container, '.duration, .video-duration');
      const views = text(container, '.video-views, .views');
      const added = text(container, '.video-added, .added');

      items.push({
        id: 'tm-' + id,
        title,
        cover,
        language: 'ja',
        mediaKind: 'video',
        authors: [],
        category: 'Video',
        badge: duration,
        uploaded: added,
        subtitle: [duration, views, added].filter(Boolean).join(' · '),
        tags: [],
      });
    }

    const next = doc.querySelector('.pagination a.prevnext, .pagination li.active + li a');
    return {
      items,
      page,
      hasNext: Boolean(next),
    };
  }

  Park.register({
    key: 'tokyomotion',
    name: 'TokyoMotion',
    version: '0.1.0',
    minAppVersion: '0.9.2',
    type: 'video',
    category: 'video',
    language: 'ja',
    browseLayout: 'grid',
    color: '#E53E3E',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: HOME,
    domains: ['www.tokyomotion.net', 'tokyomotion.net'],
    network: {
      mode: 'native',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      },
    },
    linkPatterns: ['https?://(?:www\.)?tokyomotion\.net/video/[1-9]\d{0,11}(?:/|$)'],
    idPattern: '^[1-9]\d{0,11}$',
    resolveLink(value) {
      return 'tm-' + identify(value);
    },
    defaultFeed: 'recent',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    async feed(key, { page = 1 } = {}) {
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      const p = Number(page) || 1;
      const { doc } = await read(this, `/videos?o=${feedObj.order}&page=${p}`);
      const res = parseVideos(doc, p);
      if (!res.items.length && p === 1) throw Park.error('PARSE', 'Cannot read list');
      return res;
    },
    async search({ keyword, page = 1 }) {
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      const p = Number(page) || 1;
      const { doc } = await read(this, `/search?search_query=${encodeURIComponent(q)}&search_type=videos&page=${p}`);
      return parseVideos(doc, p);
    },
    async detail(value) {
      const id = identify(value);
      const path = `/video/${id}`;
      const { doc, html } = await read(this, path);
      const title = text(doc, 'h1, .panel-title, .video-title') || `TokyoMotion #${id}`;
      const poster = doc.querySelector('video[poster]')?.getAttribute('poster')
        || doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
      const uploader = text(doc, '.user-container a, a[href*="/user/"]');
      const tags = [...doc.querySelectorAll('a[href*="/search?search_query="], .tag')].map(a => Park.html.text(a)).filter(Boolean);
      const desc = text(doc, '.video-description, #video-desc') || '';

      const streamUrls = [];
      for (const src of doc.querySelectorAll('video source[src]')) {
        const u = src.getAttribute('src');
        const label = src.getAttribute('label') || src.getAttribute('title') || 'MP4';
        if (u) streamUrls.push({ label, url: u.startsWith('//') ? 'https:' + u : u });
      }
      if (!streamUrls.length) {
        const matches = html.match(/https?:\/\/[^"'\s]+\.(?:mp4|m3u8)(?:\?[^"'\s]*)?/gi) || [];
        for (const m of [...new Set(matches)]) {
          streamUrls.push({ label: m.includes('.m3u8') ? 'HLS' : 'MP4', url: m });
        }
      }

      const episodes = streamUrls.length
        ? streamUrls.map((s, idx) => ({ id: String(idx + 1), title: s.label, url: s.url }))
        : [{ id: '1', title: 'Watch Video', url: HOME + path }];

      return {
        id: 'tm-' + id,
        title,
        url: HOME + path,
        language: 'ja',
        mediaKind: 'video',
        cover: poster.startsWith('//') ? 'https:' + poster : poster,
        authors: uploader ? [uploader] : [],
        category: 'Video',
        tags,
        uploaded: '',
        subtitle: uploader,
        description: desc || (streamUrls.length ? streamUrls.map(s => `${s.label}: ${s.url}`).join('\n') : ''),
        chapters: episodes,
        episodes,
        related: [],
      };
    },
    async videoSource(value, episodeId) {
      const info = await this.detail(value);
      const target = info.episodes.find(e => e.id === String(episodeId)) || info.episodes[0];
      if (!target?.url) throw Park.error('PARSE', 'Video stream not found');
      return {
        url: target.url,
        headers: { Referer: HOME + '/' },
      };
    },
    async textChapter(value) {
      const info = await this.detail(value);
      return {
        title: info.title,
        paragraphs: [info.description, ...info.episodes.map(e => `${e.title}: ${e.url}`)].filter(Boolean),
      };
    },
  });

  if (typeof Park.enableUpdateSubscriptions === 'function') {
    Park.enableUpdateSubscriptions(Park.__pending, {
      dimensions: [
        { key: 'search', label: 'Search Keyword', hint: 'Video keyword or tag' },
      ],
    });
  }
})();
