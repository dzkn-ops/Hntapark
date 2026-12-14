(function () {
  'use strict';

  const HOME = 'https://javhd.today';
  const description = 'JavHD.today JAV Streaming & Search';
  const labels = ['JavHD.today', description, 'Recent Videos', 'Most Viewed', 'Top Rated', 'Uncensored',
    'Cannot read list', 'Video stream not found'];
  const translations = {
    id: ['JavHD.today', 'Streaming & Pencarian JAV JavHD.today', 'Video Terbaru', 'Paling Banyak Dilihat', 'Rating Tertinggi', 'Tanpa Sensor',
      'Gagal membaca daftar', 'Aliran video tidak ditemukan'],
    'zh-Hans': ['JavHD.today', 'JavHD.today 日本成人视频在线播放与搜索', '最新视频', '最多观看', '最高评分', '无码视频',
      '列表解析失败', '未找到视频流地址'],
  };

  const feeds = [
    { key: 'recent', label: 'Recent Videos', path: '/videos?o=mr' },
    { key: 'viewed', label: 'Most Viewed', path: '/videos?o=mv' },
    { key: 'rated', label: 'Top Rated', path: '/videos?o=tr' },
    { key: 'uncensored', label: 'Uncensored', path: '/videos/uncensored' },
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

  function videoPath(href) {
    const url = address(href);
    if (!url) return '';
    const match = url.pathname.match(/^\/video\/([^/?#]+)(?:\/([^/?#]+))?\/?$/);
    if (!match) return '';
    return match[2] ? `${match[1]}/${match[2]}` : match[1];
  }

  function identify(value) {
    const input = String(value || '').trim();
    if (input.startsWith('jhd-')) return input.slice(4);
    const vp = videoPath(input);
    if (vp) return vp;
    if (/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)?$/.test(input)) return input;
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
    const cards = [...doc.querySelectorAll('.well, .video-item, .thumb, [class*="col-"] a[href*="/video/"]')];
    const items = [];
    const seen = new Set();

    for (const card of cards) {
      const link = card.matches?.('a[href]') ? card : card.querySelector('a[href*="/video/"]');
      if (!link) continue;
      const vp = videoPath(link.getAttribute('href'));
      if (!vp || seen.has(vp)) continue;
      seen.add(vp);

      const container = card.matches?.('a[href]') ? (card.closest('.well, .col-sm-6, .col-md-4, .col-xs-6, .item') || card) : card;
      const img = container.querySelector('img[data-src], img[data-original], img[src]');
      let cover = img?.getAttribute('data-src') || img?.getAttribute('data-original') || img?.getAttribute('src') || '';
      if (cover.startsWith('//')) cover = 'https:' + cover;

      const title = link.getAttribute('title')?.trim()
        || img?.getAttribute('alt')?.trim()
        || text(container, '.video-title, .title, h4, h5, strong')
        || Park.html.text(link);
      if (!title) continue;

      const duration = text(container, '.duration, .video-duration, .time');
      const views = text(container, '.video-views, .views');
      const added = text(container, '.video-added, .added');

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

    const next = doc.querySelector('.pagination a.prevnext, .pagination li.active + li a, .pagination .next a');
    return {
      items,
      page,
      hasNext: Boolean(next),
    };
  }

  Park.register({
    key: 'javhdtoday',
    name: 'JavHD.today',
    version: '0.1.0',
    minAppVersion: '0.9.2',
    type: 'video',
    category: 'video',
    language: 'ja',
    browseLayout: 'grid',
    color: '#D53F8C',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: HOME,
    domains: ['javhd.today', 'www.javhd.today'],
    network: {
      mode: 'native',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      },
    },
    linkPatterns: ['https?://(?:www\.)?javhd\.today/video/[^/?#\s]+(?:/[^/?#\s]+)?/?'],
    idPattern: '^[a-zA-Z0-9._-]+(?:/[a-zA-Z0-9._-]+)?$',
    resolveLink(value) {
      return 'jhd-' + identify(value);
    },
    defaultFeed: 'recent',
    feeds: feeds.map(({ key, label }) => ({ key, label })),
    async feed(key, { page = 1 } = {}) {
      const feedObj = feeds.find(f => f.key === key) || feeds[0];
      const p = Number(page) || 1;
      const sep = feedObj.path.includes('?') ? '&' : '?';
      const path = p > 1 ? `${feedObj.path}${sep}page=${p}` : feedObj.path;
      const { doc } = await read(this, path);
      const res = parseVideos(doc, p);
      if (!res.items.length && p === 1) throw Park.error('PARSE', 'Cannot read list');
      return res;
    },
    async search({ keyword, page = 1 }) {
      const q = String(keyword || '').trim();
      if (!q) return { items: [], page, hasNext: false };
      const p = Number(page) || 1;
      const { doc } = await read(this, `/search/videos/${encodeURIComponent(q)}?page=${p}`);
      return parseVideos(doc, p);
    },
    async detail(value) {
      const vp = identify(value);
      const path = `/video/${vp}`;
      const { doc, html } = await read(this, path);
      const title = text(doc, 'h1, .panel-title, .video-title') || `JavHD #${vp.split('/')[0]}`;
      const poster = doc.querySelector('video[poster]')?.getAttribute('poster')
        || doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
      const actors = [...doc.querySelectorAll('a[href*="/actor/"], a[href*="/pornstar/"], a[href*="/model/"]')].map(a => Park.html.text(a)).filter(Boolean);
      const tags = [...doc.querySelectorAll('a[href*="/tag/"], a[href*="/search/"], .tag')].map(a => Park.html.text(a)).filter(Boolean);
      const desc = text(doc, '.video-description, #video-desc, .description') || '';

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
      const sourceMatches = html.matchAll(/(?:file|src|video_url)\s*[:=]\s*['"](https?:[^'"]+\.(?:mp4|m3u8)[^'"]*)['"]/gi);
      for (const m of sourceMatches) {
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
        id: 'jhd-' + vp,
        title,
        url: HOME + path,
        language: 'ja',
        mediaKind: 'video',
        cover: poster.startsWith('//') ? 'https:' + poster : poster,
        authors: actors,
        category: 'JAV',
        tags,
        uploaded: '',
        subtitle: actors.join(', '),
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
        { key: 'search', label: 'Search Keyword', hint: 'JAV code or actress' },
      ],
    });
  }
})();
