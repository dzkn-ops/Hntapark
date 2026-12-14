(function () {
  'use strict';

  const sites = [
    { key: 'main', domain: 'diyibanzhu.me' },
    { key: '05', domain: '05banzhu.com' },
  ].map(site => ({ ...site, home: 'https://m.' + site.domain }));
  const number = /^[1-9]\d{0,11}$/;
  const description = '第一版主移动版，支持书库、搜索、分章阅读和追更';
  const labels = ['第一版主', description, '访问入口', '总人气', '月人气', '新书', '字数',
    '列表解析失败', '分页解析失败', '小说目录为空或受限', '仅匹配书名', '最低字数（万字）', '排除书名关键词（逗号分隔）'];
  const translations = {
    'zh-Hant': ['第一版主', '第一版主行動版，支援書庫、搜尋、分章閱讀和追更', '存取入口', '總人氣', '月人氣', '新書', '字數',
      '清單解析失敗', '分頁解析失敗', '小說目錄為空或受限', '僅比對書名', '最低字數（萬字）', '排除書名關鍵詞（逗號分隔）'],
    en: ['Diyibanzhu', 'Chinese novels with browsing, search, chapters and update tracking', 'Site address', 'All-time hits', 'Monthly hits', 'New books', 'Word count',
      'Cannot read list', 'Invalid pagination', 'Chapter list empty or restricted', 'Title matches only', 'Minimum (10,000 words)', 'Exclude title terms (comma-separated)'],
    ja: ['第一版主', '中国語小説の検索、章別閲覧、更新チェック', '接続先', '累計人気', '月間人気', '新刊', '文字数',
      '一覧を解析できません', 'ページ番号を解析できません', '目次が空か制限されています', '書名のみ一致', '最小文字数（万字）', '除外する語句（コンマ区切り）'],
    ko: ['디이반주', '중국어 소설 검색, 회차별 읽기 및 업데이트 확인', '사이트 주소', '누적 인기', '월간 인기', '신작', '글자 수',
      '목록 분석 실패', '페이지 분석 실패', '목차가 비었거나 제한됨', '제목만 일치', '최소 글자 수(만 자)', '제외할 제목 단어(쉼표 구분)'],
    es: ['Diyibanzhu', 'Novelas chinas con búsqueda, capítulos y seguimiento', 'Sitio', 'Visitas totales', 'Visitas mensuales', 'Novedades', 'Palabras',
      'Error al leer la lista', 'Error de paginación', 'Índice vacío o restringido', 'Solo títulos', 'Mínimo (10.000 palabras)', 'Excluir términos del título (con comas)'],
    ru: ['Diyibanzhu', 'Китайские романы с поиском, главами и отслеживанием обновлений', 'Адрес сайта', 'За всё время', 'За месяц', 'Новинки', 'Объём',
      'Ошибка чтения списка', 'Ошибка разбора страниц', 'Оглавление пусто или недоступно', 'Только по названию', 'Минимум (10 тыс. слов)', 'Исключить из названия (через запятую)'],
    ar: ['دي يي بان تشو', 'روايات صينية مع البحث وقراءة الفصول ومتابعة التحديثات', 'عنوان الموقع', 'إجمالي الزيارات', 'زيارات الشهر', 'كتب جديدة', 'عدد الكلمات',
      'تعذرت قراءة القائمة', 'تعذرت قراءة الصفحات', 'الفهرس فارغ أو مقيّد', 'مطابقة العنوان فقط', 'الأدنى (١٠ آلاف كلمة)', 'استبعاد كلمات من العنوان (بفواصل)'],
  };
  const shelves = [
    { key: 'latest', label: '最新', path: '/book/index.html' },
    ...['总人气', '月人气', '新书', '字数'].map((label, index) => ({
      key: 'rate' + (index + 1), label, path: `/book/rate_${index + 1}.html`,
    })),
  ];
  const text = (node, selector) => Park.html.text(node.querySelector(selector));
  const invalidPage = () => Park.error('PARSE', '分页解析失败');
  const invalidBook = () => Park.error('NOT_FOUND', '作品编号无效');
  const invalidList = () => Park.error('PARSE', '列表解析失败');
  const invalidDirectory = () => Park.error('PARSE', '小说目录为空或受限');

  function selected(source) {
    const site = sites.find(entry => entry.key === source.config.site);
    if (!site) throw Park.error('CONFIG', '筛选参数无效');
    return site;
  }

  function address(site, href) {
    if (!href || /[\s\\]/.test(href)) return null;
    try {
      const url = new URL(href, site.home + '/');
      if (url.origin === site.home && !url.username && !url.password) return url;
    } catch (_) {}
    return null;
  }

  function workNumber(site, href) {
    const url = address(site, href);
    if (!url) return '';
    if (url.pathname === '/wap.php' && url.searchParams.get('action') === 'list') {
      const id = url.searchParams.get('id');
      return number.test(id) ? id : '';
    }
    return url.pathname.match(/^\/list\/([1-9]\d{0,11})(?:_\d+_\d+)?\.html$/)?.[1] || '';
  }

  function identify(source, value) {
    const input = String(value);
    if (number.test(input)) return { site: selected(source), id: input };
    for (const site of sites) {
      const prefix = site.key + '-';
      if (input.startsWith(prefix) && number.test(input.slice(prefix.length))) return { site, id: input.slice(prefix.length) };
      if (input.startsWith(site.home + '/')) {
        const id = workNumber(site, input);
        if (id) return { site, id };
      }
    }
    throw invalidBook();
  }

  async function read(source, site, path, keyword) {
    const url = address(site, path);
    if (!url) throw Park.error('BLOCKED', '访问受限');
    const options = {
      url: url.href, origin: site.home, timeout: 18000,
      ...(keyword ? { method: 'POST', readOnly: true, form: { objectType: '2', wd: keyword } } : {}),
    };
    let response;
    try {
      response = await source.http.request(options);
      if (!keyword && response.status === 200 && !response.body?.trim() && (!response.url || response.url === url.href)) {
        throw Park.error('NETWORK', '网络连接失败');
      }
    } catch (error) {
      if (error.code !== 'NETWORK' || error.diagnostics?.reason) throw error;
      await Park.utils.sleep(400);
      response = await source.http.request(options);
    }
    const final = address(site, response.url || url.href);
    if (!final) throw Park.error('BLOCKED', '访问受限');
    const html = response.body || '';
    if (response.headers['cf-mitigated'] === 'challenge' || /_cf_chl_opt\s*=|<title>Just a moment|<title>请稍候/i.test(html.slice(0, 65536))) {
      throw Park.error('CONFIRM_REQUIRED', '站点验证暂未完成', { url: site.home + '/' });
    }
    source.http.ensureOk(response);
    if (!html.trim()) throw Park.error('NETWORK', '网络连接失败');
    if (final.pathname !== url.pathname && !(workNumber(site, url.href) && workNumber(site, final.href) === workNumber(site, url.href))) {
      throw Park.error('BLOCKED', '访问受限');
    }
    return Park.html.parse(html);
  }

  function countText(words) {
    if (!Number.isSafeInteger(words)) return '';
    return words < 10000 ? `${words} 字` : `${Math.round(words / 100) / 100} 万字`;
  }

  function item(site, link, author = '', words, category = '', subtitle = '') {
    const id = workNumber(site, link?.getAttribute('href'));
    if (!id) return null;
    const label = text(link, 'span');
    const title = Park.html.text(link).slice(/^\[.+\]$/.test(label) ? label.length : 0).trim();
    if (!title) return null;
    const count = countText(words);
    return { id: site.key + '-' + id, title, cover: '', language: 'zh', mediaKind: 'novel',
      authors: author ? [[author, count].filter(Boolean).join(' · ')] : [],
      subtitle: author ? subtitle : [count, subtitle].filter(Boolean).join('\n'), category, uploaded: '', tags: [] };
  }

  function rows(site, doc) {
    const books = new Map();
    for (const row of doc.querySelectorAll('.book-all-list li.column-2')) {
      const link = row.querySelector('a.name');
      if (!link) continue;
      const author = text(row, '.author') || text(row, '.info').match(/作者[：:]\s*(.*?)(?:\s*字数[：:]|$)/)?.[1]?.trim();
      const words = Number(text(row, '.words').match(/字数[：:]\s*(\d+)/)?.[1]);
      const book = item(site, link, author, words);
      if (!book) throw invalidList();
      const label = text(row, '.right > span, li > span');
      if (/^\d{4}-\d{2}-\d{2}$/.test(label)) book.uploaded = label;
      else if (/^(已完结|完本|连载中|连载)$/.test(label)) book.badge = label;
      books.set(book.id, { book, words, author });
    }
    return books;
  }

  function homepage(site, doc) {
    const updates = rows(site, doc);
    const books = new Map();
    for (const row of doc.querySelectorAll('.recommend li, .column-list li')) {
      const link = row.querySelector('h4 a, .name a') || row.querySelector('li > a');
      if (!link) continue;
      const id = site.key + '-' + workNumber(site, link.getAttribute('href'));
      const known = updates.get(id);
      const category = text(link, 'span').replace(/^\[|\]$/g, '');
      const author = known?.author || text(row, 'h4 span, li > span').replace(/^\[|\]$/g, '');
      const book = item(site, link, author, known?.words, category, text(row, '.summary'));
      if (!book) continue;
      book.uploaded = known?.book.uploaded || '';
      if (!books.has(id) || book.category || book.subtitle) books.set(id, book);
    }
    for (const [id, entry] of updates) if (!books.has(id)) books.set(id, entry.book);
    if (!books.size) throw invalidList();
    return { items: [...books.values()], page: 1, hasNext: false };
  }

  function pagination(doc) {
    const pager = doc.querySelector('.pagelistbox');
    const counts = text(doc, '.mod.page, .book-all-list .txt-list').match(/共\s*(\d+)\s*页\s*\/\s*(\d+)\s*条记录/);
    const options = [...(pager?.querySelectorAll('select[name="pagelist"] option') || [])];
    const page = pager ? Number(text(pager, 'strong')) : 1;
    const totalPages = options.length || Number(counts?.[1] || 1);
    if (!Number.isSafeInteger(page) || page < 1 || (totalPages && page > totalPages)) throw invalidPage();
    return { pager, page, totalPages, options, total: counts ? Number(counts[2]) : undefined };
  }

  function listPage(site, doc, page, search = false, matches = () => true) {
    const entries = [...rows(site, doc).values()];
    const paging = pagination(doc);
    if (paging.page !== page) throw invalidPage();
    if (!entries.length && !(search && paging.total === 0)) throw invalidList();
    const next = [...(paging.pager?.querySelectorAll('a[href]') || [])].find(link => Park.html.text(link) === String(page + 1));
    const href = next?.getAttribute('href') || paging.options[page]?.getAttribute('value');
    const cursor = href && address(site, href)?.pathname;
    if (page < paging.totalPages && !cursor) throw invalidPage();
    return { items: entries.filter(matches).map(entry => entry.book), page, totalPages: paging.totalPages,
      total: paging.total, hasNext: page < paging.totalPages, cursor };
  }

  function belongsTo(site, doc, id) {
    return [...doc.querySelectorAll('.breadcrumb a[href]')].some(link =>
      workNumber(site, link.getAttribute('href')) === id && Park.html.text(link).endsWith('章节目录'));
  }

  function directoryLinks(site, doc, id, page) {
    const section = [...doc.querySelectorAll('.chapter-list')].find(block => text(block, 'h4').endsWith('章节列表'));
    if (!belongsTo(site, doc, id) || !section) throw invalidDirectory();
    const chapters = [...section.querySelectorAll('li a[href]')].map(link => {
      const path = address(site, link.getAttribute('href'))?.pathname;
      const chapter = path?.match(/^\/view\/([1-9]\d{0,11})\.html$/)?.[1];
      const title = Park.html.text(link);
      if (!chapter || !title) throw invalidDirectory();
      return { id: chapter, title };
    });
    const paging = pagination(doc);
    if (paging.page !== page || !chapters.length) throw invalidDirectory();
    return { chapters, ...paging };
  }

  async function directory(source, site, id, doc) {
    const first = directoryLinks(site, doc, id, 1);
    if (first.totalPages > 500) throw invalidPage();
    let expected = first.total;
    const paths = first.options.map((option, index) => {
      const path = address(site, option.getAttribute('value'))?.pathname;
      const parts = path?.match(/^\/list\/(\d+)_(\d+)_(\d+)\.html$/);
      if (!parts || parts[1] !== id || Number(parts[3]) !== index + 1) throw invalidPage();
      expected ??= Number(parts[2]);
      if (expected !== Number(parts[2])) throw invalidPage();
      return path;
    });
    if (first.totalPages > 1 && paths.length !== first.totalPages) throw invalidPage();
    const rest = await Park.utils.mapLimit(paths.slice(1), 2, async (path, index) => {
      const next = directoryLinks(site, await read(source, site, path), id, index + 2);
      if (next.totalPages !== first.totalPages) throw invalidPage();
      return next.chapters;
    });
    const chapters = new Map();
    for (const group of [first.chapters, ...rest]) {
      for (const chapter of group) if (!chapters.has(chapter.id)) chapters.set(chapter.id, chapter);
    }
    if (expected !== undefined && chapters.size !== expected) throw invalidDirectory();
    return [...chapters.values()];
  }

  function chapterPart(site, doc, id, chapter, page) {
    const title = text(doc, 'h1.page-title');
    const root = doc.querySelector('#nr1');
    if (!title || !root) {
      if (/请先登录|登录后阅读|付费阅读/.test(doc.body.textContent)) throw Park.error('LOGIN_REQUIRED', '请先登录');
      throw Park.error('PARSE', '小说正文为空或受限');
    }
    if (!belongsTo(site, doc, id)) throw invalidBook();
    const pages = [...root.querySelectorAll('.chapterPages a, .chapterPages .curr')];
    const paths = pages.map((node, index) => {
      const position = index + 1;
      if (node.classList.contains('curr')) {
        if (position !== page || Number(Park.html.text(node).match(/\d+/)?.[0]) !== page) throw invalidPage();
        return null;
      }
      const path = address(site, node.getAttribute('href'))?.pathname;
      if (position === page || path !== `/view/${chapter}_${position}.html`) throw invalidPage();
      return path;
    });
    if (paths.length > 200 || (paths.length && paths[page - 1] !== null) || (!paths.length && page > 1)) throw invalidPage();
    const continued = /本章未完.{0,24}继续阅读/.test(root.textContent);
    if (continued && page >= paths.length) throw invalidPage();
    for (const node of root.querySelectorAll('.chapterPages, .slide-ad, .ad, .ads, .readinline, .contentadv, script, style, iframe')) node.remove();
    for (const node of root.querySelectorAll('font')) if (/^本章未完/.test(Park.html.text(node))) node.remove();
    const paragraphs = [];
    const wrapped = /<br\s*\/?>\s*<br\s*\/?>/i.test(root.innerHTML);
    if (wrapped && !root.querySelector('p,div')) {
      let breaks = 0;
      for (const node of root.childNodes) {
        if (node.nodeName === 'BR') { breaks++; continue; }
        const line = node.textContent.trim();
        if (!line) continue;
        if (!paragraphs.length || breaks >= 2 || /^(?:字数[：:]|\d{4}\/\d+\/\d+)/.test(line)) paragraphs.push(line);
        else paragraphs[paragraphs.length - 1] += line;
        breaks = 0;
      }
    } else paragraphs.push(...Park.html.paragraphs(root));
    if (/^\[\s*本章完\s*\]$/.test(paragraphs[paragraphs.length - 1])) paragraphs.pop();
    if (!paragraphs.length) throw Park.error('PARSE', '小说正文为空或受限');
    return { title, paths, paragraphs, continued };
  }

  Park.register({
    key: 'diyibanzhu', name: '第一版主', version: '0.1.0', minAppVersion: '0.9.2',
    type: 'novel', category: 'novel', language: 'zh', browseLayout: 'list', color: '#8B5140', description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: sites[0].home, domains: sites.map(site => site.domain), network: { mode: 'auto' },
    settings: [{ key: 'site', type: 'select', label: '访问入口', default: 'main',
      values: sites.map(site => ({ value: site.key, label: 'm.' + site.domain })) }],
    linkPatterns: ['(https://m\\.(?:diyibanzhu\\.me|05banzhu\\.com)/(?:list/[1-9]\\d{0,11}(?:_\\d+_\\d+)?\\.html|wap\\.php\\?action=list&id=[1-9]\\d{0,11}))(?![\\w./])'],
    idPattern: '^[1-9]\\d{0,11}$',
    resolveLink(value) {
      const {site, id} = identify(this, value);
      return site.key + '-' + id;
    },
    defaultFeed: 'recommended',
    feeds: [{key:'recommended', label:'推荐'}, ...shelves.map(({key, label}) => ({key, label}))],
    searchFilters: [
      {key:'titleOnly', label:'仅匹配书名', type:'switch', default:false},
      {key:'minimum', label:'最低字数（万字）', type:'number', default:0},
      {key:'exclude', label:'排除书名关键词（逗号分隔）', type:'text', default:''},
    ],
    async feed(key, {page = 1, cursor} = {}) {
      const site = selected(this);
      if (key === 'recommended') return homepage(site, await read(this, site, '/'));
      const shelf = shelves.find(entry => entry.key === key);
      if (!shelf || !number.test(String(page))) throw Park.error('CONFIG', '筛选参数无效');
      let path = shelf.path;
      if (page > 1) {
        const option = cursor ? null : pagination(await read(this, site, path)).options[page - 1];
        path = cursor || option?.getAttribute('value');
        const match = path?.match(/^\/book\/(?:([1-4])_)?\d+_(\d+)\.html$/);
        if (!match || Number(match[2]) !== Number(page) || (match[1] ? 'rate' + match[1] : 'latest') !== key) throw invalidPage();
      }
      return listPage(site, await read(this, site, path), Number(page));
    },
    async search({keyword, page = 1, cursor, filters = {}}) {
      const site = selected(this);
      const query = String(keyword || '').trim();
      if (!query) return { items: [], page, hasNext: false };
      if (!number.test(String(page)) || query.length > 256) throw Park.error('CONFIG', '筛选参数无效');
      let doc;
      if (page > 1) {
        const match = typeof cursor === 'string' && cursor.match(/^\/search_top_[^/?#\\\s]+_\d+_(\d+)\.html$/);
        if (!match || Number(match[1]) !== Number(page)) throw invalidPage();
        doc = await read(this, site, cursor);
      } else doc = await read(this, site, '/wap.php?action=search', query);
      if (text(doc, 'h1.page-title') !== query + '搜索结果') throw invalidList();
      const excluded = String(filters.exclude || '').toLowerCase().split(/[,，、;；\n]/).map(term => term.trim()).filter(Boolean);
      const minimum = Number(filters.minimum || 0) * 10000;
      if (!Number.isFinite(minimum) || minimum < 0) throw Park.error('CONFIG', '筛选参数无效');
      const result = listPage(site, doc, Number(page), true, ({book, words}) => {
        const title = book.title.toLowerCase();
        return (!filters.titleOnly || title.includes(query.toLowerCase())) && !excluded.some(term => title.includes(term)) &&
          (!minimum || words >= minimum);
      });
      if (filters.titleOnly || excluded.length || minimum) delete result.total;
      return result;
    },
    async detail(value) {
      const { site, id } = identify(this, value);
      const path = '/wap.php?action=list&id=' + id;
      const doc = await read(this, site, path);
      const title = text(doc, '.detail h1');
      if (!title) throw invalidDirectory();
      const fields = Park.html.paragraphs(doc.querySelector('.detail .info'));
      const field = label => fields.find(line => line.startsWith(label))?.slice(label.length).trim() || '';
      const author = field('作者：');
      const related = new Map();
      for (const link of doc.querySelectorAll('.column-list .name a[href]')) {
        const book = item(site, link);
        if (book && book.id !== site.key + '-' + id) related.set(book.id, book);
      }
      return { id: site.key + '-' + id, title, url: site.home + path, language:'zh', mediaKind:'novel', cover:'',
        authors: author ? [author] : [], category: field('类型：'), tags: [], uploaded: '',
        subtitle: countText(Number(field('字数：') || NaN)), badge: text(doc, '.detail .status').replace(/[•.]+$/, ''),
        description: Park.html.paragraphs(doc.querySelector('.book-intro .bd')).join('\n'),
        chapters: await directory(this, site, id, doc), related: [...related.values()] };
    },
    async textChapter(value, chapterId) {
      const { site, id } = identify(this, value);
      const chapter = String(chapterId);
      if (!number.test(chapter)) throw Park.error('NOT_FOUND', '章节编号无效');
      const first = chapterPart(site, await read(this, site, `/view/${chapter}.html`), id, chapter, 1);
      const parts = await Park.utils.mapLimit(first.paths.slice(1), 2, async (path, index) => {
        const part = chapterPart(site, await read(this, site, path), id, chapter, index + 2);
        if (part.title !== first.title || part.paths.length !== first.paths.length) throw invalidPage();
        return part;
      });
      const paragraphs = first.paragraphs;
      let previous = first;
      for (const part of parts) {
        if (previous.continued && !/[。！？…」”]$/.test(paragraphs[paragraphs.length - 1])) {
          paragraphs[paragraphs.length - 1] += part.paragraphs.shift();
        }
        paragraphs.push(...part.paragraphs);
        previous = part;
      }
      return {title:first.title, paragraphs};
    },
  });

  if (typeof Park.enableUpdateSubscriptions === 'function') {
    Park.enableUpdateSubscriptions(Park.__pending, { dimensions:[
      { key:'work', label:'作品连载', hint:'作品编号或详情链接' },
      { key:'search', label:'搜索关键词', hint:'输入作品、作者或话题关键词' },
    ] });
  }
})();
