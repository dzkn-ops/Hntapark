(function () {
  'use strict';

  const sites = [
    { key: 'main', domain: 'javhd.today', home: 'https://javhd.today' },
    { key: 'backup', domain: 'javhdz.today', home: 'https://javhdz.today' },
  ];

  const allowedHosts = new Set([
    'javhd.today', 'www.javhd.today',
    'javhdz.today', 'www.javhdz.today',
  ]);

  const description = 'JavHD.today JAV Streaming & Search';
  const labels = ['JavHD.today', description, 'Site Mirror', 'Recent Videos', 'Most Viewed', 'Top Rated', 'Jav Sub', 'Uncensored',
    'Cannot read list', 'Video stream not found'];
  const translations = {
    id: ['JavHD.today', 'Streaming & Pencarian JAV JavHD.today', 'Alamat Mirror', 'Video Terbaru', 'Paling Banyak Dilihat', 'Rating Tertinggi', 'Subtitle Inggris', 'Tanpa Sensor',
      'Gagal membaca daftar', 'Aliran video tidak ditemukan'],
    'zh-Hans': ['JavHD.today', 'JavHD.today 日本成人视频在线播放与搜索', '访问线路', '最新视频', '最多观看', '最高评分', '英文字幕', '无码视频',
      '列表解析失败', '未找到视频流地址'],
  };

  const feeds = [
    { key: 'recent', label: 'Recent Videos', paths: ['/', '/videos', '/recent/'] },
    { key: 'viewed', label: 'Most Viewed', paths: ['/popular/', '/most-view-today/', '/most-view-week/'] },
    { key: 'rated', label: 'Top Rated', paths: ['/rated/', '/best-jav/'] },
    { key: 'javsub', label: 'Jav Sub', paths: ['/jav-sub/', '/category/jav-sub/'] },
    { key: 'uncensored', label: 'Uncensored', paths: ['/uncensored/', '/category/uncensored/'] },
  ];

  const ignoredPrefixes = new Set([
    'tag', 'tags', 'actor', 'actors', 'pornstar', 'pornstars', 'model', 'models',
    'category', 'categories', 'studio', 'studios', 'search', 'page', 'login',
    'signup', 'calendar', 'topcharts', 'playlists', 'request', 'photos', 'users',
    'recent', 'popular', 'rated', 'best-jav', 'latest-update', 'most-view-today',
    'most-view-week', 'jav-sub', 'uncensored', 'reducing-mosaic', 'amateur', 'news',
    'latest-news', 'dmca', 'faq', 'contact', 'terms', 'privacy', 'videos', 'video'
  ]);

  const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

  const text = (node, selector) => Park.html.text(node?.querySelector(selector));

  function selectedSite(source) {
    return sites.find(s => s.key === source?.config?.site) || sites[0];
  }

  function address(site, href) {
    if (!href || /[\s\\]/.test(href)) return null;
    try {
      const url = new URL(href, site.home + '/');
      if (allowedHosts.has(url.hostname.toLowerCase())) return url;
    } catch (_) {}
    return null;
  }

  function extractId(site, href) {
    const url = address(site, href);
    if (!url) return '';
    const p = url.pathname.replace(/^\/|\/$/g, '');
    if (!p || url.search) return '';
    const parts = p.split('/');
    const firstSeg = parts[0].toLowerCase();

    if (/^\d{3,12}$/.test(firstSeg)) {
      return p;
    }
    if (ignoredPrefixes.has(firstSeg)) {
      if ((firstSeg === 'video' || firstSeg === 'videos') && parts.length >= 2 && /^\d{3,12}$/.test(parts[1])) {
        return p;
      }
      return '';
    }
    if (/^[a-zA-Z0-9]{2,12}-\d{2,6}(?:-[^?#]+)?$/i.test(firstSeg)) {
      return p;
    }
    return '';
  }

  function identify(source, value) {
    const input = String(value || '').trim();
    if (input.startsWith('jhd-')) return input.slice(4);
    for (const s of sites) {
      const vp = extractId(s, input);
      if (vp) return vp;
    }
    if (/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*$/.test(input)) return input;
    throw Park.error('NOT_FOUND', 'Invalid video ID');
  }

  async function read(source, site, path) {
    const url = address(site, path);
    if (!url) throw Park.error('BLOCKED', 'Invalid URL');
    const response = await source.http.request({
      url: url.href,
      origin: site.home,
      headers: {
        Referer: site.home + '/',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': UA,
      },
      timeout: 25000,
    });
    const html = response.body || '';
    const status = response.status || 0;
    const pageTitle = (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || '').trim();
    if (response.headers['cf-mitigated'] === 'challenge' || /_cf_chl_opt\s*=|<title>Just a moment/i.test(html.slice(0, 65536))) {
      throw Park.error('CONFIRM_REQUIRED', 'Cloudflare verification required', { url: site.home + '/' });
    }
    source.http.ensureOk(response);
    if (!html.trim()) throw Park.error('NETWORK', 'Empty response');
    return {
      doc: Park.html.parse(html),
      html,
      status,
      pageTitle,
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
    if (cover.startsWith('//')) cover = 'https:' + cover;
    return cover;
  }

  function parseVideos(site, doc, html, page) {
    const items = [];
    const seen = new Set();

    if (doc) {
      const links = [...doc.querySelectorAll('a[href]')];
      for (const link of links) {
        const vp = extractId(site, link.getAttribute('href'));
        if (!vp) continue;
        const numericId = vp.split('/')[0];
        if (seen.has(numericId)) continue;

        const container = link.closest('.well, .item, .thumb, .video-item, article, .col-sm-6, .col-md-4, .col-md-3, .col-xs-6, li, div') || link;
        const cover = extractCover(container);
        const img = container.querySelector('img');

        let title = link.getAttribute('title')?.trim()
          || img?.getAttribute('alt')?.trim()
          || text(container, '.video-title, .title, h2, h3, h4, h5, strong')
          || Park.html.text(link);

        if (!title || title.length < 3) {
          const slugPart = vp.split('/')[1] || vp;
          title = slugPart.replace(/-/g, ' ').trim();
        }
        if (!title || title.length < 2) continue;

        seen.add(numericId);
        const duration = text(container, '.duration, .video-duration, .time');
        const views = text(container, '.video-views, .views');
        const added = text(container, '.video-added, .added, time');

        items.push({
          id: 'jhd-' + vp,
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

    if (!items.length && html) {
      const rx = /href=["'](?:https?:\/\/(?:www\.)?javhdz?\.today)?\/(\d{3,12}\/[a-zA-Z0-9._-]+)\/?["']/gi;
      for (const m of html.matchAll(rx)) {
        const vp = m[1];
        const numericId = vp.split('/')[0];
        if (seen.has(numericId)) continue;
        seen.add(numericId);
        const title = (vp.split('/')[1] || vp).replace(/-/g, ' ').trim();
        items.push({
          id: 'jhd-' + vp,
          title,
          cover: '',
          language: 'ja',
          mediaKind: 'video',
          authors: [],
          category: 'JAV',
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
      hasNext: Boolean(next) || items.length >= 12,
    };
  }

  function cleanMediaUrl(raw) {
    if (!raw) return '';
    let u = String(raw).trim()
      .replace(/\\\//g, '/')
      .replace(/&amp;/g, '&')
      .replace(/\u002F/gi, '/');
    if (u.startsWith('//')) u = 'https:' + u;
    if (!/^https?:\/\//i.test(u)) return '';
    return u;
  }

  function extractStreams(doc, html, pageUrl) {
    const directStreams = [];
    const embedStreams = [];
    const seen = new Set();

    const addDirect = (label, rawUrl) => {
      const clean = cleanMediaUrl(rawUrl);
      if (!clean || seen.has(clean)) return;
      // Abaikan thumbnail/poster gambar
      if (/\.(?:jpg|jpeg|png|webp|gif)(?:\?|$)/i.test(clean)) return;
      seen.add(clean);
      directStreams.push({ label, url: clean, direct: true });
    };

    const addEmbed = (label, rawUrl) => {
      const clean = cleanMediaUrl(rawUrl);
      if (!clean || seen.has(clean) || clean === pageUrl) return;
      seen.add(clean);
      embedStreams.push({ label, url: clean, direct: false });
    };

    // 1. Tag <video> dan <source>
    for (const v of (doc?.querySelectorAll('video[src]') || [])) {
      addDirect(v.getAttribute('label') || 'Stream', v.getAttribute('src'));
    }
    for (const s of (doc?.querySelectorAll('video source[src], source[src]') || [])) {
      addDirect(s.getAttribute('label') || s.getAttribute('title') || 'MP4', s.getAttribute('src'));
    }

    // 2. Pola atribut/script umum pada player video (JWPlayer, Video.js, KVS, HLS/MP4)
    const patterns = [
      /(?:video_(?:alt_)?url(?:\d+)?|file|src|stream_url|hls_url|mp4_url)\s*[:=]\s*['"]([^'"]+\.(?:mp4|m3u8)(?:\?[^'"]*)?)['"]/gi,
      /["'](https?:(?:\\\/|[^"'\s])+\.(?:mp4|m3u8)(?:\?[^"'\s]*)?)["']/gi,
    ];
    for (const rx of patterns) {
      for (const m of html.matchAll(rx)) {
        const u = cleanMediaUrl(m[1]);
        if (!u) continue;
        const qMatch = u.match(/(\d{3,4}p)/i);
        const label = qMatch ? qMatch[1] : (u.toLowerCase().includes('.m3u8') ? 'HLS (m3u8)' : 'MP4');
        addDirect(label, u);
      }
    }

    // 3. Iframe / embed player fallback
    for (const ifr of (doc?.querySelectorAll('iframe[src]') || [])) {
      const src = ifr.getAttribute('src') || '';
      if (/facebook|twitter|addthis|disqus|ads|banner|analytics/i.test(src)) continue;
      addEmbed('Embed Player', src);
    }

    return [...directStreams, ...embedStreams];
  }

  Park.register({
    key: 'javhdtoday',
    name: 'JavHD.today',
    version: '0.1.6',
    minAppVersion: '0.9.2',
    type: 'video',
    category: 'video',
    language: 'ja',
    browseLayout: 'grid',
    color: '#D53F8C',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: sites[0].home,
    domains: ['javhd.today', 'www.javhd.today', 'javhdz.today', 'www.javhdz.today'],
    settings: [
      {
        key: 'site',
        type: 'select',
        label: 'Site Mirror',
        default: 'main',
        values: sites.map(s => ({ value: s.key, label: s.domain })),
      },
    ],
    network: {
      mode: 'webview',
      headers: {
        'User-Agent': UA,
      },
    },
    linkPatterns: ['https?://(?:www\.)?javhdz?\.today/[^?#\s]+'],
    idPattern: '^[a-zA-Z0-9._-]+(?:/[a-zA-Z0-9._-]+)*$',
    resolveLink(value) {
      return 'jhd-' + identify(this, value);
    },
    defaultFeed: 'recent',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    async feed(key, { page = 1 } = {}) {
      const site = selectedSite(this);
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      const p = Number(page) || 1;
      let lastErr;
      for (const basePath of feedObj.paths) {
        try {
          let path;
          if (basePath === '/') {
            path = p > 1 ? `/page/${p}/` : '/';
          } else if (basePath.includes('?')) {
            path = p > 1 ? `${basePath}&page=${p}` : basePath;
          } else {
            const cleanBase = basePath.replace(/\/$/, '');
            path = p > 1 ? `${cleanBase}/page/${p}/` : `${cleanBase}/`;
          }
          const { doc, html } = await read(this, site, path);
          const res = parseVideos(site, doc, html, p);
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
      const site = selectedSite(this);
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      const p = Number(page) || 1;
      const slug = encodeURIComponent(q).replace(/%20/g, '-');
      const searchPaths = [
        p > 1 ? `/page/${p}/?s=${encodeURIComponent(q)}` : `/?s=${encodeURIComponent(q)}`,
        p > 1 ? `/search/${slug}/page/${p}/` : `/search/${slug}/`,
        p > 1 ? `/search/videos/${encodeURIComponent(q)}?page=${p}` : `/search/videos/${encodeURIComponent(q)}`,
      ];
      for (const sp of searchPaths) {
        try {
          const { doc, html } = await read(this, site, sp);
          const res = parseVideos(site, doc, html, p);
          if (res.items.length) return res;
        } catch (err) {
          if (err.code === 'CONFIRM_REQUIRED') throw err;
        }
      }
      return { items: [], page: p, hasNext: false };
    },
    async detail(value) {
      const site = selectedSite(this);
      const vp = identify(this, value);
      const path = `/${vp.replace(/^\//, '')}/`;
      const pageUrl = site.home + path;
      const { doc, html } = await read(this, site, path);
      const title = text(doc, 'h1, .headline h1, .video-title, .entry-title') || `JavHD #${vp}`;
      const poster = cleanMediaUrl(
        doc?.querySelector('meta[property="og:image"]')?.getAttribute('content')
        || doc?.querySelector('video[poster]')?.getAttribute('poster')
        || ''
      );
      const actors = [...(doc?.querySelectorAll('a[href*="/pornstar/"], a[href*="/actor/"], a[href*="/model/"]') || [])].map(a => Park.html.text(a)).filter(Boolean);
      const tags = [...(doc?.querySelectorAll('a[href*="/tag/"], a[href*="/tags/"], a[href*="/category/"], .tag') || [])].map(a => Park.html.text(a)).filter(Boolean);
      const desc = text(doc, '.description, .video-description, #video-desc') || '';

      const streams = extractStreams(doc, html, pageUrl);
      const episodes = streams.map((s, idx) => ({
        id: String(idx + 1),
        title: s.label,
        url: s.url,
      }));

      const streamSummary = streams.length
        ? streams.map(s => `${s.label}: ${s.url}`).join('\n')
        : `Halaman asli: ${pageUrl}\n(Stream langsung tidak ditemukan di HTML statis; gunakan tombol buka web/browser jika embed memakai JS)`;

      return {
        id: 'jhd-' + vp,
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
      const site = selectedSite(this);
      const info = await this.detail(value);
      const target = info.episodes.find(e => e.id === String(episodeId)) || info.episodes[0];
      if (!target?.url) throw Park.error('PARSE', 'Video stream not found');
      return {
        url: target.url,
        headers: {
          Referer: info.url || (site.home + '/'),
          Origin: site.home,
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
