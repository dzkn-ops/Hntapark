(function () {
  'use strict';

  const SITES = [
    { home: 'https://javgg.net', host: 'javgg.net' },
    { home: 'https://www.javgg.net', host: 'www.javgg.net' },
  ];
  const allowedHosts = new Set(['javgg.net', 'www.javgg.net']);
  const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

  const description = 'JavGG JAV Streaming & Search';
  const labels = ['JavGG', description, 'Recent Videos', 'Most Viewed', 'Top Rated', 'Jav Sub', 'Uncensored',
    'Cannot read list', 'Video stream not found'];
  const translations = {
    id: ['JavGG', 'Streaming & Pencarian JAV JavGG', 'Video Terbaru', 'Paling Banyak Dilihat', 'Rating Tertinggi', 'Subtitle Inggris', 'Tanpa Sensor',
      'Gagal membaca daftar', 'Aliran video tidak ditemukan'],
    'zh-Hans': ['JavGG', 'JavGG 日本成人视频在线播放与搜索', '最新视频', '最多观看', '最高评分', '英文字幕', '无码视频',
      '列表解析失败', '未找到视频流地址'],
  };

  const feeds = [
    { key: 'recent', label: 'Recent Videos', paths: ['/', '/new-release/', '/videos/'] },
    { key: 'viewed', label: 'Most Viewed', paths: ['/most-viewed/', '/popular/'] },
    { key: 'rated', label: 'Top Rated', paths: ['/top-rated/', '/trending/'] },
    { key: 'javsub', label: 'Jav Sub', paths: ['/subbed/', '/jav-sub/', '/genre/english-sub/'] },
    { key: 'uncensored', label: 'Uncensored', paths: ['/uncensored/', '/genre/uncensored/'] },
  ];

  const ignoredFirstSegments = new Set([
    'tag', 'tags', 'genre', 'genres', 'category', 'categories', 'actress', 'actresses',
    'actor', 'actors', 'pornstar', 'pornstars', 'maker', 'makers', 'studio', 'studios',
    'search', 'page', 'dmca', 'contact', 'privacy', 'terms', 'faq', 'videos', 'video'
  ]);

  const text = (node, selector) => Park.html.text(node?.querySelector(selector));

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

  function address(baseHome, href) {
    if (!href || /[\s\\]/.test(href)) return null;
    try {
      const url = new URL(href, baseHome + '/');
      if (allowedHosts.has(url.hostname.toLowerCase())) return url;
    } catch (_) {}
    return null;
  }

  function extractId(baseHome, href) {
    const url = address(baseHome, href);
    if (!url || url.search) return '';
    const cleanPath = url.pathname.replace(/^\/|\/$/g, '');
    if (!cleanPath) return '';
    const parts = cleanPath.split('/');
    const first = parts[0].toLowerCase();

    if (ignoredFirstSegments.has(first)) {
      if ((first === 'video' || first === 'videos') && parts.length >= 2) {
        return parts.slice(1).join('/');
      }
      return '';
    }

    if (/^[a-zA-Z0-9]{2,12}-\d{2,6}(?:-[^?#]+)?$/i.test(first) || /^\d{3,12}$/.test(first)) {
      return cleanPath;
    }
    return '';
  }

  function identify(value) {
    const input = String(value || '').trim();
    if (!input) throw Park.error('NOT_FOUND', 'Invalid video ID');
    const stripped = input.replace(/^jgg-/, '');
    for (const s of SITES) {
      const fromUrl = extractId(s.home, stripped);
      if (fromUrl) return fromUrl;
    }
    if (/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*$/.test(stripped)) return stripped;
    throw Park.error('NOT_FOUND', 'Invalid video ID');
  }

  async function read(source, baseHome, path) {
    const url = address(baseHome, path);
    if (!url) throw Park.error('BLOCKED', 'Invalid URL');
    const response = await source.http.request({
      url: url.href,
      origin: baseHome,
      headers: {
        Referer: baseHome + '/',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': UA,
      },
      timeout: 22000,
    });
    const html = response.body || '';
    source.http.ensureOk(response);
    if (!html.trim()) throw Park.error('NETWORK', 'Empty response');
    const isChallenge = response.headers?.['cf-mitigated'] === 'challenge'
      || /_cf_chl_opt\s*=|<title>Just a moment/i.test(html.slice(0, 65536));
    return {
      doc: Park.html.parse(html),
      html,
      isChallenge,
      finalUrl: response.url || url.href,
    };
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

  function parseVideos(baseHome, doc, page) {
    const items = [];
    const seen = new Set();

    if (doc) {
      const links = [...doc.querySelectorAll('a[href]')];
      for (const link of links) {
        const vid = extractId(baseHome, link.getAttribute('href'));
        if (!vid) continue;
        const keyId = vid.toLowerCase();
        if (seen.has(keyId)) continue;

        const container = link.closest('.item, .thumb, .video-item, .movie-item, article, .col-sm-6, .col-md-4, .col-md-3, .col-xs-6, li, div') || link;
        const cover = extractCover(container);
        const img = container.querySelector('img');

        let title = link.getAttribute('title')?.trim()
          || img?.getAttribute('alt')?.trim()
          || text(container, '.video-title, .title, h2, h3, h4, h5, strong')
          || Park.html.text(link);

        if (!title || title.length < 2) {
          title = vid.replace(/[-/]+/g, ' ').trim();
        }
        if (!title || title.length < 2) continue;

        seen.add(keyId);
        const duration = text(container, '.duration, .video-duration, .time, .quality');
        const views = text(container, '.views, .video-views');
        const added = text(container, '.added, .date, time');

        items.push({
          id: 'jgg-' + vid,
          title,
          cover,
          language: 'ja',
          mediaKind: 'video',
          authors: [],
          category: 'JAV',
          badge: duration,
          uploaded: added,
          subtitle: [duration, views, added].filter(Boolean).join(' · '),
          tags: [],
        });
      }
    }

    const next = doc?.querySelector('.pagination a.next, .pagination .next a, a.next, .pagination li.active + li a');
    return {
      items,
      page,
      hasNext: Boolean(next) || items.length >= 12,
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
    key: 'javgg',
    name: 'JavGG',
    version: '0.1.2',
    minAppVersion: '0.9.2',
    type: 'video',
    category: 'video',
    language: 'ja',
    browseLayout: 'grid',
    color: '#805AD5',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: SITES[0].home,
    domains: ['javgg.net', 'www.javgg.net'],
    network: {
      mode: 'native',
      headers: {
        'User-Agent': UA,
      },
    },
    linkPatterns: ['https?://(?:www\.)?javgg\.net/[^?#\s]+'],
    idPattern: '^[a-zA-Z0-9._-]+(?:/[a-zA-Z0-9._-]+)*$',
    resolveLink(value) {
      return 'jgg-' + identify(value);
    },
    defaultFeed: 'recent',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    async feed(key, { page = 1 } = {}) {
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      const p = Number(page) || 1;
      let lastErr;
      let sawChallenge = false;

      for (const site of SITES) {
        for (const basePath of feedObj.paths) {
          try {
            const cleanBase = basePath.replace(/\/$/, '');
            const path = p > 1
              ? (cleanBase ? `${cleanBase}/page/${p}/` : `/page/${p}/`)
              : (cleanBase || '/');
            const { doc, isChallenge } = await read(this, site.home, path);
            const res = parseVideos(site.home, doc, p);
            if (res.items.length) return res;
            if (isChallenge) sawChallenge = true;
          } catch (err) {
            lastErr = err;
          }
        }
      }

      if (sawChallenge) {
        throw Park.error('CONFIRM_REQUIRED', 'Verification required', { url: SITES[0].home + '/' });
      }
      if (lastErr) throw lastErr;
      throw Park.error('PARSE', 'Cannot read list');
    },
    async search({ keyword, page = 1 }) {
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      const p = Number(page) || 1;
      const searchPaths = [
        p > 1 ? `/page/${p}/?s=${encodeURIComponent(q)}` : `/?s=${encodeURIComponent(q)}`,
        p > 1 ? `/search/${encodeURIComponent(q)}/page/${p}/` : `/search/${encodeURIComponent(q)}/`,
      ];
      for (const site of SITES) {
        for (const sp of searchPaths) {
          try {
            const { doc } = await read(this, site.home, sp);
            const res = parseVideos(site.home, doc, p);
            if (res.items.length) return res;
          } catch (_) {}
        }
      }
      return { items: [], page: p, hasNext: false };
    },
    async detail(value) {
      const vid = identify(value);
      const path = `/${vid.replace(/^\//, '')}/`;
      const pageUrl = SITES[0].home + path;
      const { doc, html } = await read(this, SITES[0].home, path);
      const title = text(doc, 'h1, .video-title, .entry-title') || `JavGG #${vid}`;
      const poster = cleanUrl(
        doc?.querySelector('meta[property="og:image"]')?.getAttribute('content')
        || doc?.querySelector('video[poster]')?.getAttribute('poster')
        || ''
      );
      const actors = [...(doc?.querySelectorAll('a[href*="/actress/"], a[href*="/actor/"], a[href*="/pornstar/"]') || [])].map(a => Park.html.text(a)).filter(Boolean);
      const tags = [...(doc?.querySelectorAll('a[href*="/tag/"], a[href*="/genre/"], a[href*="/category/"], .tag') || [])].map(a => Park.html.text(a)).filter(Boolean);
      const desc = text(doc, '.description, .video-description, .entry-content') || '';

      const streams = extractStreams(doc, html, pageUrl);
      const episodes = streams.map((s, idx) => ({
        id: String(idx + 1),
        title: s.label,
        url: s.url,
      }));

      const streamSummary = streams.length
        ? streams.map(s => `${s.label}: ${s.url}`).join('\n')
        : `Halaman asli: ${pageUrl}`;

      return {
        id: 'jgg-' + vid,
        title,
        url: pageUrl,
        language: 'ja',
        mediaKind: 'video',
        cover: poster,
        authors: actors,
        category: 'JAV',
        tags,
        uploaded: '',
        subtitle: actors.join(', '),
        description: desc ? `${desc}\n\n${streamSummary}` : streamSummary,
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
          Referer: info.url || (SITES[0].home + '/'),
          Origin: SITES[0].home,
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
        { key: 'search', label: 'Search Keyword', hint: 'JAV code or actress' },
      ],
    });
  }
})();
