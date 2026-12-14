(function () {
  'use strict';

  const HOME = 'https://www.tokyomotion.net';
  const ALT_HOME = 'https://tokyomotion.net';
  const allowedHosts = new Set(['www.tokyomotion.net', 'tokyomotion.net']);
  const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

  const description = 'TokyoMotion Video Streaming & Search';
  const labels = ['TokyoMotion', description, 'Recent Videos', 'Most Viewed', 'Top Rated', 'Most Favorited',
    'Cannot read list', 'Video stream not found'];
  const translations = {
    id: ['TokyoMotion', 'Streaming & Pencarian Video TokyoMotion', 'Video Terbaru', 'Paling Banyak Dilihat', 'Rating Tertinggi', 'Paling Difavoritkan',
      'Gagal membaca daftar', 'Aliran video tidak ditemukan'],
    'zh-Hans': ['TokyoMotion', 'TokyoMotion 视频在线播放与搜索', '最新视频', '最多观看', '最高评分', '最多收藏',
      '列表解析失败', '未找到视频流地址'],
  };

  const feeds = [
    { key: 'recent', label: 'Recent Videos', paths: ['/videos/recent', '/recent', '/'] },
    { key: 'viewed', label: 'Most Viewed', paths: ['/videos/viewed', '/popular', '/videos/popular'] },
    { key: 'rated', label: 'Top Rated', paths: ['/videos/top-rated', '/top-rated'] },
    { key: 'favorited', label: 'Most Favorited', paths: ['/videos/most-favorited', '/most-favorited'] },
  ];

  const text = (node, selector) => Park.html.text(node?.querySelector(selector));

  function address(href) {
    if (!href || /[\s\\]/.test(href)) return null;
    try {
      const url = new URL(href, HOME + '/');
      if (allowedHosts.has(url.hostname.toLowerCase())) return url;
    } catch (_) {}
    return null;
  }

  function extractVideoId(href) {
    const url = address(href);
    if (!url) return '';
    const match = url.pathname.match(/^\/(?:video|watch|v|embed)\/([a-zA-Z0-9._-]+)(?:\/([^/?#]+))?\/?$/i);
    if (!match) return '';
    return match[2] ? `${match[1]}/${match[2]}` : match[1];
  }

  function identify(value) {
    const input = String(value || '').trim();
    if (!input) throw Park.error('NOT_FOUND', 'Invalid video ID');
    const prefixed = input.replace(/^tkm-/, '');
    const extracted = extractVideoId(prefixed);
    if (extracted) return extracted;
    if (/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)?$/.test(prefixed)) return prefixed;
    throw Park.error('NOT_FOUND', 'Invalid video ID');
  }

  async function read(source, path) {
    const url = address(path);
    if (!url) throw Park.error('BLOCKED', 'Invalid URL');
    const response = await source.http.request({
      url: url.href,
      origin: HOME,
      headers: {
        Referer: HOME + '/',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': UA,
      },
      timeout: 22000,
    });
    const html = response.body || '';
    if (response.headers['cf-mitigated'] === 'challenge' || /_cf_chl_opt\s*=|<title>Just a moment/i.test(html.slice(0, 65536))) {
      throw Park.error('CONFIRM_REQUIRED', 'Cloudflare verification required', { url: HOME + '/' });
    }
    source.http.ensureOk(response);
    if (!html.trim()) throw Park.error('NETWORK', 'Empty response');
    return {
      doc: Park.html.parse(html),
      html,
      finalUrl: response.url || url.href,
    };
  }

  function cleanUrl(raw) {
    if (!raw) return '';
    let u = String(raw).trim()
      .replace(/\\\//g, '/')
      .replace(/&amp;/g, '&')
      .replace(/\u002F/gi, '/');
    if (u.startsWith('//')) u = 'https:' + u;
    if (!/^https?:\/\//i.test(u)) return '';
    return u;
  }

  function extractCover(container) {
    const img = container.querySelector('img[data-src], img[data-original], img[data-lazy-src], img[data-lazy], img[src]');
    let cover = img?.getAttribute('data-src')
      || img?.getAttribute('data-original')
      || img?.getAttribute('data-lazy-src')
      || img?.getAttribute('data-lazy')
      || img?.getAttribute('src')
      || '';
    if (!cover || cover.startsWith('data:')) {
      const styled = container.querySelector('[style*="background-image"]');
      const st = styled?.getAttribute('style') || '';
      const m = st.match(/url\(['"]?([^'")]+)['"]?\)/i);
      if (m) cover = m[1];
    }
    return cleanUrl(cover);
  }

  function parseVideos(doc, html, page) {
    const items = [];
    const seen = new Set();

    if (doc) {
      const links = [...doc.querySelectorAll('a[href]')];
      for (const link of links) {
        const vid = extractVideoId(link.getAttribute('href'));
        if (!vid) continue;
        const baseId = vid.split('/')[0];
        if (seen.has(baseId)) continue;

        const container = link.closest('.well, .item, .thumb, .video-item, .col-sm-6, .col-md-4, .col-md-3, .col-xs-6, li, div') || link;
        const cover = extractCover(container);
        const img = container.querySelector('img');

        let title = link.getAttribute('title')?.trim()
          || img?.getAttribute('alt')?.trim()
          || text(container, '.video-title, .title, h3, h4, h5, strong')
          || Park.html.text(link);
        if (!title || title.length < 2) title = `TokyoMotion #${baseId}`;

        seen.add(baseId);
        const duration = text(container, '.duration, .video-duration, .time');
        const views = text(container, '.video-views, .views, .hd-text');
        const added = text(container, '.video-added, .added, time');

        items.push({
          id: 'tkm-' + vid,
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
    }

    if (!items.length && html) {
      const rx = /href=["'](?:https?:\/\/(?:www\.)?tokyomotion\.net)?\/(?:video|watch|v)\/([a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)?)\/?["']/gi;
      for (const m of html.matchAll(rx)) {
        const vid = m[1];
        const baseId = vid.split('/')[0];
        if (seen.has(baseId)) continue;
        seen.add(baseId);
        items.push({
          id: 'tkm-' + vid,
          title: `TokyoMotion #${baseId}`,
          cover: '',
          language: 'ja',
          mediaKind: 'video',
          authors: [],
          category: 'Video',
          badge: '',
          uploaded: '',
          subtitle: '',
          tags: [],
        });
      }
    }

    const next = doc?.querySelector('.pagination a.next, .pagination .next a, a.next, .pagination li.active + li a, a.prevnext');
    return {
      items,
      page,
      hasNext: Boolean(next) || items.length >= 16,
    };
  }

  function extractStreams(doc, html, pageUrl) {
    const direct = [];
    const embeds = [];
    const seen = new Set();

    const pushDirect = (label, raw) => {
      const u = cleanUrl(raw);
      if (!u || seen.has(u)) return;
      if (/\.(?:jpg|jpeg|png|webp|gif)(?:\?|$)/i.test(u)) return;
      seen.add(u);
      direct.push({ label, url: u });
    };

    const pushEmbed = (label, raw) => {
      const u = cleanUrl(raw);
      if (!u || seen.has(u) || u === pageUrl) return;
      seen.add(u);
      embeds.push({ label, url: u });
    };

    for (const v of (doc?.querySelectorAll('video[src]') || [])) {
      pushDirect(v.getAttribute('label') || 'Stream', v.getAttribute('src'));
    }
    for (const s of (doc?.querySelectorAll('video source[src], source[src]') || [])) {
      pushDirect(s.getAttribute('label') || s.getAttribute('title') || 'MP4', s.getAttribute('src'));
    }

    const patterns = [
      /(?:video_(?:alt_)?url(?:\d+)?|file|src|stream_url|hls_url|mp4_url)\s*[:=]\s*['"]([^'"]+\.(?:mp4|m3u8)(?:\?[^'"]*)?)['"]/gi,
      /["'](https?:(?:\\\/|[^"'\s])+\.(?:mp4|m3u8)(?:\?[^"'\s]*)?)["']/gi,
    ];
    for (const rx of patterns) {
      for (const m of html.matchAll(rx)) {
        const u = cleanUrl(m[1]);
        if (!u) continue;
        const q = u.match(/(\d{3,4}p)/i);
        pushDirect(q ? q[1] : (u.toLowerCase().includes('.m3u8') ? 'HLS (m3u8)' : 'MP4'), u);
      }
    }

    for (const ifr of (doc?.querySelectorAll('iframe[src]') || [])) {
      const src = ifr.getAttribute('src') || '';
      if (/facebook|twitter|addthis|disqus|ads|banner|analytics/i.test(src)) continue;
      pushEmbed('Embed Player', src);
    }

    return [...direct, ...embeds];
  }

  Park.register({
    key: 'tokyomotion',
    name: 'TokyoMotion',
    version: '0.1.1',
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
      mode: 'webview',
      headers: {
        'User-Agent': UA,
      },
    },
    linkPatterns: ['https?://(?:www\.)?tokyomotion\.net/(?:video|watch|v)/[^?#\s]+'],
    idPattern: '^[a-zA-Z0-9._-]+(?:/[a-zA-Z0-9._-]+)?$',
    resolveLink(value) {
      return 'tkm-' + identify(value);
    },
    defaultFeed: 'recent',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    async feed(key, { page = 1 } = {}) {
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      const p = Number(page) || 1;
      let lastErr;
      for (const basePath of feedObj.paths) {
        try {
          const cleanBase = basePath.replace(/\/$/, '');
          const path = p > 1
            ? (cleanBase ? `${cleanBase}?page=${p}` : `/?page=${p}`)
            : (cleanBase || '/');
          const { doc, html } = await read(this, path);
          const res = parseVideos(doc, html, p);
          if (res.items.length) return res;
        } catch (err) {
          lastErr = err;
          if (err.code === 'CONFIRM_REQUIRED') throw err;
        }
      }
      if (lastErr) throw lastErr;
      throw Park.error('PARSE', 'Cannot read list');
    },
    async search({ keyword, page = 1 }) {
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      const p = Number(page) || 1;
      const searchPaths = [
        `/search/videos?search_query=${encodeURIComponent(q)}&page=${p}`,
        `/search?q=${encodeURIComponent(q)}&page=${p}`,
      ];
      for (const sp of searchPaths) {
        try {
          const { doc, html } = await read(this, sp);
          const res = parseVideos(doc, html, p);
          if (res.items.length) return res;
        } catch (err) {
          if (err.code === 'CONFIRM_REQUIRED') throw err;
        }
      }
      return { items: [], page: p, hasNext: false };
    },
    async detail(value) {
      const vid = identify(value);
      const path = `/video/${vid}`;
      const pageUrl = HOME + path;
      const { doc, html } = await read(this, path);
      const title = text(doc, 'h1, .video-title, .panel-title') || `TokyoMotion #${vid.split('/')[0]}`;
      const poster = cleanUrl(
        doc?.querySelector('video[poster]')?.getAttribute('poster')
        || doc?.querySelector('meta[property="og:image"]')?.getAttribute('content')
        || ''
      );
      const uploader = text(doc, '.username a, a[href*="/user/"], a[href*="/users/"]');
      const tags = [...(doc?.querySelectorAll('a[href*="/tag/"], a[href*="/category/"], .tag') || [])].map(a => Park.html.text(a)).filter(Boolean);
      const desc = text(doc, '.video-description, #video-desc, .description') || '';

      const streams = extractStreams(doc, html, pageUrl);
      const episodes = streams.map((s, idx) => ({
        id: String(idx + 1),
        title: s.label,
        url: s.url,
      }));

      const streamInfo = streams.length
        ? streams.map(s => `${s.label}: ${s.url}`).join('\n')
        : `Halaman asli: ${pageUrl}\n(Jika player bawaan gagal memutar stream terproteksi, buka halaman di WebView/browser)`;

      return {
        id: 'tkm-' + vid,
        title,
        url: pageUrl,
        language: 'ja',
        mediaKind: 'video',
        cover: poster,
        authors: uploader ? [uploader] : [],
        category: 'Video',
        tags,
        uploaded: '',
        subtitle: uploader,
        description: desc ? `${desc}\n\n${streamInfo}` : streamInfo,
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
        headers: {
          Referer: info.url || (HOME + '/'),
          Origin: HOME,
          'User-Agent': UA,
        },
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
