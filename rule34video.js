(function () {
  'use strict';

  const HOME = 'https://rule34video.com';
  const number = /^[1-9]\d{0,11}$/;
  const description = 'Rule34Video 3D & Hentai Video Streaming';
  const labels = ['Rule34Video', description, 'Latest Updates', 'Most Viewed', 'Top Rated', 'Most Favorited',
    'Cannot read list', 'Video stream not found'];
  const translations = {
    id: ['Rule34Video', 'Streaming Video 3D & Hentai Rule34Video', 'Terbaru', 'Paling Banyak Dilihat', 'Rating Tertinggi', 'Paling Difavoritkan',
      'Gagal membaca daftar', 'Aliran video tidak ditemukan'],
    'zh-Hans': ['Rule34Video', 'Rule34Video 3D与动漫视频在线播放', '最新更新', '最多观看', '最高评分', '最多收藏',
      '列表解析失败', '未找到视频流地址'],
  };

  const feeds = [
    { key: 'latest', label: 'Latest Updates', path: '/latest-updates/' },
    { key: 'viewed', label: 'Most Viewed', path: '/most-popular/' },
    { key: 'rated', label: 'Top Rated', path: '/top-rated/' },
    { key: 'favorited', label: 'Most Favorited', path: '/most-favourited/' },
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

  function videoInfo(href) {
    const url = address(href);
    if (!url) return null;
    const match = url.pathname.match(/^\/video\/([1-9]\d{0,11})(?:\/([^/?#]+))?\/?$/);
    if (!match) return null;
    return { id: match[1], slug: match[2] || '' };
  }

  function identify(value) {
    const input = String(value || '').trim();
    if (input.startsWith('r34v-')) return input.slice(5);
    const info = videoInfo(input);
    if (info) return info.slug ? `${info.id}/${info.slug}` : info.id;
    if (/^[1-9]\d{0,11}(?:\/[a-zA-Z0-9._-]+)?$/.test(input)) return input;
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
      throw Park.error('CONFIRM_REQUIRED', 'Cloudflare verification required', { url: HOME + '/' });
    }
    source.http.ensureOk(response);
    if (!html.trim()) throw Park.error('NETWORK', 'Empty response');
    return { doc: Park.html.parse(html), html };
  }

  function parseVideos(doc, page) {
    const cards = [...doc.querySelectorAll('.item, .thumb, .video-item, [class*="list-videos"] .item')];
    const items = [];
    const seen = new Set();

    for (const card of cards) {
      const link = card.querySelector('a[href*="/video/"]');
      if (!link) continue;
      const info = videoInfo(link.getAttribute('href'));
      if (!info || seen.has(info.id)) continue;
      seen.add(info.id);

      const img = card.querySelector('img[data-original], img[data-src], img[src]');
      let cover = img?.getAttribute('data-original') || img?.getAttribute('data-src') || img?.getAttribute('src') || '';
      if (cover.startsWith('//')) cover = 'https:' + cover;

      const title = link.getAttribute('title')?.trim()
        || img?.getAttribute('alt')?.trim()
        || text(card, '.title, strong, h3, h4')
        || Park.html.text(link);
      if (!title) continue;

      const duration = text(card, '.duration, .time');
      const views = text(card, '.views');
      const added = text(card, '.added');
      const rating = text(card, '.rating');
      const fullId = info.slug ? `${info.id}/${info.slug}` : info.id;

      items.push({
        id: 'r34v-' + fullId,
        title,
        cover,
        language: 'en',
        mediaKind: 'video',
        authors: [],
        category: 'Video',
        badge: duration,
        uploaded: added,
        subtitle: [duration, views, rating].filter(Boolean).join(' · '),
        tags: [],
      });
    }

    const next = doc.querySelector('.pagination .next a, .pagination li.next a, a[data-action="ajax"][data-block-id][data-parameters*="from"]');
    return {
      items,
      page,
      hasNext: Boolean(next),
    };
  }

  Park.register({
    key: 'rule34video',
    name: 'Rule34Video',
    version: '0.1.0',
    minAppVersion: '0.9.2',
    type: 'video',
    category: 'video',
    language: 'en',
    browseLayout: 'grid',
    color: '#88C057',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: HOME,
    domains: ['rule34video.com', 'www.rule34video.com'],
    network: {
      mode: 'native',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      },
    },
    linkPatterns: ['https?://(?:www\.)?rule34video\.com/video/[1-9]\d{0,11}(?:/[^/?#\s]+)?/?'],
    idPattern: '^[1-9]\d{0,11}(?:/[a-zA-Z0-9._-]+)?$',
    resolveLink(value) {
      return 'r34v-' + identify(value);
    },
    defaultFeed: 'latest',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    async feed(key, { page = 1 } = {}) {
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      const p = Number(page) || 1;
      const path = p > 1 ? `${feedObj.path}${p}/` : feedObj.path;
      const { doc } = await read(this, path);
      const res = parseVideos(doc, p);
      if (!res.items.length && p === 1) throw Park.error('PARSE', 'Cannot read list');
      return res;
    },
    async search({ keyword, page = 1 }) {
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      const p = Number(page) || 1;
      const slug = encodeURIComponent(q).replace(/%20/g, '-');
      const path = p > 1 ? `/search/${slug}/${p}/` : `/search/${slug}/`;
      const { doc } = await read(this, path);
      return parseVideos(doc, p);
    },
    async detail(value) {
      const ident = identify(value);
      const path = `/video/${ident}/`;
      const { doc, html } = await read(this, path);
      const title = text(doc, 'h1, .headline h1, .title_video') || `Rule34Video #${ident.split('/')[0]}`;
      const poster = doc.querySelector('meta[property="og:image"]')?.getAttribute('content')
        || doc.querySelector('video[poster]')?.getAttribute('poster') || '';
      const uploader = text(doc, '.username a, a[href*="/members/"], .info a[href*="/models/"]');
      const tags = [...doc.querySelectorAll('a[href*="/tags/"], a[href*="/categories/"]')].map(a => Park.html.text(a)).filter(Boolean);
      const desc = text(doc, '.description, .info .row');

      const streamUrls = [];
      const seenUrl = new Set();
      const addStream = (label, rawUrl) => {
        if (!rawUrl || seenUrl.has(rawUrl)) return;
        const clean = rawUrl.replace(/\\\//g, '/');
        if (!/^https?:\/\//.test(clean)) return;
        seenUrl.add(clean);
        streamUrls.push({ label, url: clean });
      };

      for (const src of doc.querySelectorAll('video source[src]')) {
        addStream(src.getAttribute('label') || src.getAttribute('title') || 'MP4', src.getAttribute('src'));
      }
      const kvsMatches = html.matchAll(/video_(?:alt_)?url(?:\d+)?\s*:\s*['"](https?:[^'"]+\.(?:mp4|m3u8)[^'"]*)['"]/gi);
      for (const m of kvsMatches) {
        const u = m[1];
        const qMatch = u.match(/(\d{3,4}p)/i);
        addStream(qMatch ? qMatch[1] : (u.includes('.m3u8') ? 'HLS' : 'MP4'), u);
      }
      if (!streamUrls.length) {
        const generic = html.match(/https?:\/\/[^"'\s]+\.(?:mp4|m3u8)(?:\?[^"'\s]*)?/gi) || [];
        for (const u of generic) {
          addStream(u.includes('.m3u8') ? 'HLS' : 'MP4', u);
        }
      }

      const episodes = streamUrls.length
        ? streamUrls.map((s, idx) => ({ id: String(idx + 1), title: s.label, url: s.url }))
        : [{ id: '1', title: 'Watch Video', url: HOME + path }];

      return {
        id: 'r34v-' + ident,
        title,
        url: HOME + path,
        language: 'en',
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
        { key: 'search', label: 'Search Keyword', hint: 'Tag or video keyword' },
      ],
    });
  }
})();
