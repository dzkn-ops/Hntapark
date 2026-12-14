(function () {
  'use strict';

  const domains = Array.from({ length: 9 }, (_, index) => `mumu${String(index + 1).repeat(6)}.com`);
  const defaultDomain = domains[2];
  const originFor = domain => `https://www.${domain}`;
  const probeTimeout = 3000;
  const cacheMinutes = [10, 30, 60, 360];
  const cacheLabels = ['10 分钟', '30 分钟', '60 分钟', '6 小时'];
  const NUMBER = /^[1-9]\d{0,11}$/;
  const categories = ['全部', '玄幻奇幻', '仙侠武侠', '都市言情', '穿越历史', '科幻灵异', '藏经阁', '其他类别'];
  const sorts = ['monthvisit', 'allvisit', 'lastupdate', 'postdate', 'size'];
  const description = '中文小说，支持推荐、分类筛选、搜索和分章阅读';
  const labels = ['目目小说', description, ...categories.slice(1), '状态', '连载中', '已完本', '月人气', '总人气', '新书', '字数',
    '关键词包含 GBK 不支持的字符', '列表解析失败', '分页解析失败', '小说目录为空或受限', '请先登录', '访问线路',
    '自动测速（推荐）', '自动故障切换', '测速缓存时间', ...cacheLabels];
  const translations = {
    'zh-Hant': ['目目小說', '中文小說，支援推薦、分類篩選、搜尋和分章閱讀',
      '玄幻奇幻', '仙俠武俠', '都市言情', '穿越歷史', '科幻靈異', '藏經閣', '其他類別',
      '狀態', '連載中', '已完本', '月人氣', '總人氣', '新書', '字數',
      '關鍵詞含有 GBK 不支援的字元', '清單解析失敗', '分頁解析失敗', '小說目錄為空或受限', '請先登入', '存取線路',
      '自動測速（推薦）', '自動故障切換', '測速快取時間', '10 分鐘', '30 分鐘', '60 分鐘', '6 小時'],
    en: ['Mumu Novels', 'Chinese novels with recommendations, filters, search and chapter reading',
      'Fantasy', 'Martial arts', 'Urban romance', 'History & time travel', 'Sci-fi & supernatural', 'Archives', 'Other',
      'Status', 'Ongoing', 'Completed', 'Monthly hits', 'All-time hits', 'New books', 'Word count',
      'The query contains characters not supported by GBK', 'Cannot read the list', 'Cannot read page numbers', 'Chapter list empty or restricted', 'Sign in first', 'Mirror',
      'Fastest mirror (recommended)', 'Automatic failover', 'Speed test cache duration', '10 minutes', '30 minutes', '60 minutes', '6 hours'],
    ja: ['目目小説', '中国語小説のおすすめ、絞り込み、検索、章別閲覧',
      'ファンタジー', '仙侠・武侠', '現代恋愛', '歴史・転生', 'SF・怪奇', '蔵書', 'その他',
      '状態', '連載中', '完結', '月間人気', '累計人気', '新刊', '文字数',
      'GBK 非対応の文字が含まれています', '一覧を解析できません', 'ページ番号を解析できません', '目次が空か制限されています', 'ログインしてください', '接続先',
      '速度測定で選択（推奨）', '障害時に自動切替', '測定結果の保存期間', '10 分', '30 分', '60 分', '6 時間'],
    ko: ['무무 소설', '추천, 필터, 검색 및 회차별 읽기를 지원하는 중국어 소설',
      '판타지', '무협', '현대 로맨스', '역사와 시간 여행', 'SF와 초자연', '서고', '기타',
      '상태', '연재 중', '완결', '월간 인기', '누적 인기', '신작', '글자 수',
      'GBK가 지원하지 않는 문자가 있습니다', '목록 분석 실패', '페이지 분석 실패', '목차가 비었거나 제한됨', '먼저 로그인하세요', '접속 서버',
      '자동 속도 측정(권장)', '장애 시 자동 전환', '속도 측정 캐시 시간', '10분', '30분', '60분', '6시간'],
    es: ['Novelas Mumu', 'Novelas en chino con recomendaciones, filtros, búsqueda y lectura por capítulos',
      'Fantasía', 'Artes marciales', 'Romance urbano', 'Historia y viajes en el tiempo', 'Ciencia ficción y misterio', 'Archivo', 'Otros',
      'Estado', 'En curso', 'Finalizado', 'Visitas del mes', 'Visitas totales', 'Novedades', 'Palabras',
      'La búsqueda incluye caracteres no compatibles con GBK', 'No se pudo leer la lista', 'Error de paginación', 'Índice vacío o restringido', 'Inicia sesión primero', 'Servidor',
      'Servidor más rápido (recomendado)', 'Cambio automático en caso de fallo', 'Duración de la caché de velocidad', '10 minutos', '30 minutos', '60 minutos', '6 horas'],
    ru: ['Романы Mumu', 'Китайские романы с рекомендациями, фильтрами, поиском и чтением по главам',
      'Фэнтези', 'Боевые искусства', 'Городская романтика', 'История и путешествия во времени', 'Фантастика и мистика', 'Архив', 'Прочее',
      'Статус', 'Выходит', 'Завершено', 'За месяц', 'За всё время', 'Новинки', 'Объём',
      'Запрос содержит символы вне GBK', 'Ошибка чтения списка', 'Ошибка разбора страниц', 'Оглавление пусто или недоступно', 'Сначала войдите', 'Зеркало',
      'Самое быстрое зеркало (рекомендуется)', 'Автопереход при сбое', 'Срок хранения замеров', '10 минут', '30 минут', '60 минут', '6 часов'],
    ar: ['روايات مومو', 'روايات صينية مع توصيات وتصفية وبحث وقراءة حسب الفصل',
      'فانتازيا', 'فنون قتالية', 'رومانسية معاصرة', 'تاريخ وسفر عبر الزمن', 'خيال علمي وظواهر خارقة', 'الأرشيف', 'أخرى',
      'الحالة', 'مستمرة', 'مكتملة', 'زيارات الشهر', 'إجمالي الزيارات', 'كتب جديدة', 'عدد الكلمات',
      'يحتوي البحث على أحرف لا يدعمها GBK', 'تعذرت قراءة القائمة', 'تعذرت قراءة أرقام الصفحات', 'الفهرس فارغ أو مقيّد', 'سجل الدخول أولاً', 'الخادم',
      'أسرع خادم (موصى به)', 'تبديل تلقائي عند الفشل', 'مدة حفظ نتائج السرعة', '10 دقائق', '30 دقيقة', '60 دقيقة', '6 ساعات'],
  };
  const options = [
    { key: 'category', label: '分类', type: 'select', default: '0',
      values: categories.map((label, index) => ({ label, value: String(index) })) },
    { key: 'status', label: '状态', type: 'select', default: '0',
      values: ['全部', '连载中', '已完本'].map((label, index) => ({ label, value: String(index) })) },
  ];
  const glyphs = {
    '0026372214': '丝', '0092238155': '阴', '0146287633': '露', '0473556214': '含', '0486110525': '水',
    '0551722925': '唇', '0678663477': '情', '0756494362': '偷', '0783213298': '丁', '0923672614': '死',
    '0961296593': '弹', '1063785572': '搞', '1082275499': '台', '1801354585': '勃', '1810002091': '九',
    '1947937898': '粉', '2063259833': '色', '2090369734': '熟', '2173857009': '高', '2174754224': '暴',
    '2276251664': '嫩', '2444947917': '性', '2633701054': '棒', '2761875847': '胸', '2769203094': '未',
    '2811411890': '亡', '2965616717': '爱', '3043454467': '日', '3296363576': '欲', '3309926634': '辛',
    '3342690501': '舌', '3382216428': '义', '3746262645': '舔', '3893173869': '个', '4006928252': '吞',
    '4017050851': '交', '4481675898': '荡', '4488426878': '缝', '4668655063': '潮', '4740869798': '操',
    '4766000693': '精', '4808579862': '臀', '5004143384': '乱', '5105645092': '温', '5110754259': '吸',
    '5213317466': '具', '5229950952': '肉', '5245263419': '轮', '5260398634': '指', '5265224411': '干',
    '5318824731': '妈', '5366734122': '共', '5429058065': '弟', '5518664754': '骚', '5710915044': '童',
    '5732450242': '母', '5736430795': '内', '5910985788': '足', '5946892177': '淫', '5969522288': '亲',
    '6050660618': '屁', '6197424834': '中', '6259252852': '杀', '6281647881': '流', '6378369235': '胡',
    '6514831790': '血', '6768988724': '鸡', '6789528781': '学', '6855685283': '摇', '7051410763': '马',
    '7051993783': '硬', '7074467222': '逼', '7130632296': '席', '7508904751': '帮', '8087788059': '国',
    '8478694653': '主', '8592042303': '腐', '8698737337': '奶', '8926554707': '炸', '8954155954': '炮',
    '8993789017': '洞', '8997927012': '灭', '9134848937': '做', '9308659858': '射', '9763512263': '美',
    '9821815185': '裸', '9829762678': '妇', '9860153795': '麻', '9925956069': '处',
    '0423651377': '插', '0720742117': '乳', '0975893408': '吟', '1697595086': '斩', '2033008053': '撸',
    '2293535402': '兽', '2471389451': '湿', '2553168545': '穴', '4538628495': '挤', '5758773674': '棍',
    '6534003186': '蜜', '7618693335': '呻', '8025291368': '锦', '8280163404': '蛋', '8666880661': '凌',
    '9636759436': '药', '9928120606': '腿',
    '1040782805': '奸', '1607055014': '酸', '3089649511': '宫', '4933790542': '枪', '5318162318': '贱',
    '6957748176': '尸', '7228562021': '纪', '8051876761': '漪',
  };

  let gbkTable;
  function encodeKeyword(keyword) {
    if (!gbkTable) {
      const bytes = new Uint8Array(126 * 190 * 2);
      for (let index = 0; index < bytes.length / 2; index++) {
        bytes[index * 2] = 129 + Math.floor(index / 190);
        bytes[index * 2 + 1] = 64 + index % 190 + (index % 190 >= 63 ? 1 : 0);
      }
      gbkTable = new TextDecoder('gbk').decode(bytes);
    }
    const escapeByte = value => '%' + value.toString(16).toUpperCase();
    return Array.from(keyword, character => {
      if (character.charCodeAt(0) < 128) return encodeURIComponent(character);
      const index = gbkTable.indexOf(character);
      if (index < 0 || character === '\ufffd') throw Park.error('CONFIG', '关键词包含 GBK 不支持的字符');
      return escapeByte(129 + Math.floor(index / 190)) + escapeByte(64 + index % 190 + (index % 190 >= 63 ? 1 : 0));
    }).join('');
  }

  function canSwitch(error) {
    if (error.code === 'TIMEOUT') return true;
    if (error.code === 'HTTP') return [502, 503, 504].includes(error.status);
    if (error.code !== 'NETWORK') return false;
    const reason = error.diagnostics?.reason ?? 'NETWORK';
    return ['DNS', 'CONNECTION', 'CONNECT_TIMEOUT', 'RECEIVE_TIMEOUT', 'SEND_TIMEOUT', 'NETWORK'].includes(reason);
  }

  let pendingTest;

  async function measureMirrors(source) {
    let cancelled = false;
    const results = await Park.utils.mapLimit(domains, 3, async domain => {
      if (cancelled) return null;
      const start = Date.now();
      try {
        const doc = await documentAt(source, originFor(domain), '/', undefined, probeTimeout);
        const elapsed = Date.now() - start;
        if (elapsed < 0 || elapsed > probeTimeout) return { domain, retry: true };
        return { domain, elapsed, home: recommended(doc) };
      } catch (error) {
        if (error.code === 'CANCELLED') {
          cancelled = true;
          throw error;
        }
        return canSwitch(error) ? { domain, retry: true } : null;
      }
    });
    const valid = results.filter(result => result?.home).sort((left, right) => left.elapsed - right.elapsed);
    const order = valid.map(result => result.domain);
    if (order.length) order.push(...results.filter(result => result?.retry).map(result => result.domain));
    const ranking = { checkedAt: Date.now(), order };
    source.store.set('mirrorRanking', ranking);
    return { ranking, home: valid[0]?.home };
  }

  async function fastestMirrors(source) {
    const ranking = source.store.get('mirrorRanking');
    const minutes = Number(source.config.speedCacheMinutes);
    if (Array.isArray(ranking?.order) && ranking.order.every(domain => domains.includes(domain)) &&
        new Set(ranking.order).size === ranking.order.length && Number.isSafeInteger(ranking.checkedAt)) {
      const age = Date.now() - ranking.checkedAt;
      const ttl = ranking.order.length ? (cacheMinutes.includes(minutes) ? minutes : 30) : 1;
      if (age >= 0 && age < ttl * 60000) return { ranking };
    }
    if (!pendingTest) pendingTest = measureMirrors(source).finally(() => { pendingTest = null; });
    return pendingTest;
  }

  async function withMirror(source, load) {
    const selected = source.config.mirror;
    const automatic = selected === 'auto' || selected === 'speed';
    if (!automatic && !domains.includes(selected)) throw Park.error('CONFIG', '筛选参数无效');
    const { ranking, home } = selected === 'speed' ? await fastestMirrors(source) : {};
    const saved = source.store.get('lastMirror');
    const preferred = domains.includes(saved) ? saved : defaultDomain;
    const fallback = [preferred, ...domains.filter(domain => domain !== preferred)];
    const candidates = !automatic ? [selected] : ranking?.order.length ? ranking.order : fallback;
    for (const [index, domain] of candidates.entries()) {
      const origin = originFor(domain);
      let failure;
      const read = async (path, body) => {
        if (failure) throw failure;
        try {
          return await documentAt(source, origin, path, body);
        } catch (error) {
          failure = error;
          throw error;
        }
      };
      try {
        const result = await load(read, origin, index === 0 ? home : undefined);
        if (automatic && source.store.get('lastMirror') === saved && saved !== domain) {
          source.store.set('lastMirror', domain);
        }
        if (index && ranking?.order.length && source.store.get('mirrorRanking') === ranking) {
          const order = [...candidates.slice(index), ...candidates.slice(0, index)];
          source.store.set('mirrorRanking', { checkedAt: ranking.checkedAt, order });
        }
        return result;
      } catch (error) {
        if (index === candidates.length - 1 || !canSwitch(error)) throw error;
      }
    }
  }

  function decodePage(raw, encoding) {
    const bytes = value => Uint8Array.from(value, character => character.charCodeAt(0));
    const decoder = new TextDecoder(encoding);
    const html = decoder.decode(bytes(raw));
    if (encoding !== 'gbk' || !html.includes('chapter-list')) return html;

    const title = raw.match(/<h1>([^<]+)<\/h1>/i)?.[1];
    if (!title || !/[\x80-\xff]/.test(title)) return html;
    const utf8 = new TextDecoder('utf-8');
    const bookTitle = utf8.decode(bytes(title));
    if (bookTitle.includes('\ufffd')) return html;
    const headings = [...raw.matchAll(/<h4>([^<]+)<\/h4>/gi)];
    const mixed = headings.some(([, heading]) => heading.startsWith(title) &&
      decoder.decode(bytes(heading.slice(title.length))) === '章节列表');
    if (!mixed) return html;

    const decodeField = field => {
      const value = utf8.decode(bytes(field));
      if (!value.includes('\ufffd') && /[\u3400-\u9fff\uff01-\uff60]/.test(value)) return value;
      return field.split(title).map(part => decoder.decode(bytes(part))).join(bookTitle);
    };
    return raw.replace(/[^<>\r\n]+/g, field => {
      if (!/[\x80-\xff]/.test(field)) return field;
      const trimmed = field.trimStart();
      if (decoder.decode(bytes(trimmed.slice(0, 6))) === '作者：') return '作者：' + decodeField(trimmed.slice(6));
      return decodeField(field);
    });
  }

  async function documentAt(source, origin, path, body, timeout = 10000) {
    const url = origin + path;
    const headers = { Referer: origin + '/' };
    if (body) Object.assign(headers, { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin });
    const response = await source.http.request({
      url, headers, responseType: 'base64', followRedirects: false, timeout,
      ...(body ? { method: 'POST', body, readOnly: true } : {}),
    });
    if (response.url && response.url !== url) throw Park.error('BLOCKED', '访问受限');
    const encoding = /utf-?8/i.test(response.headers['content-type'] || '') ? 'utf-8' : 'gbk';
    const html = decodePage(atob(response.body), encoding);
    if (/_guard\/html\.js\?js=slider_html|<title>拖动验证<\/title>/i.test(html)) {
      throw Park.error('CONFIRM_REQUIRED', '站点验证暂未完成', { url: origin + '/' });
    }
    source.http.ensureOk(response);
    if (response.status !== 200) throw Park.error('HTTP', 'HTTP {status}', { status: response.status, params: { status: response.status } });
    return Park.html.parse(html.replace(/<img\b[^>]*\bsrc=["']\/toimg\/data\/(\d+)\.png["'][^>]*>/gi,
      (_, code) => glyphs[code] || '□'));
  }

  const text = (root, selector) => Park.html.text(root.querySelector(selector));
  function bookPath(id) {
    if (!NUMBER.test(String(id))) throw Park.error('NOT_FOUND', '作品编号无效');
    return '/' + Math.floor(Number(id) / 1000) + '/' + id + '/';
  }

  function wordCount(value) {
    const words = Number(value.match(/^字数[：:]\s*(\d+)$/)?.[1]);
    if (!Number.isSafeInteger(words)) return '';
    return words < 10000 ? `${words} 字` : `${Math.round(words / 100) / 100} 万字`;
  }

  function book(link, author = '', category = '', subtitle = '', count = '') {
    const href = link?.getAttribute('href') || '';
    const id = href.match(/^\/\d+\/([1-9]\d{0,11})\/$/)?.[1];
    if (!id || href !== bookPath(id)) return null;
    const title = Park.html.text(link);
    if (!title) return null;
    const authors = author ? [count ? `${author} · ${count}` : author] : [];
    const summary = author || !count ? subtitle : [count, subtitle].filter(Boolean).join('\n');
    return { id, title, authors, category, subtitle: summary, tags: [], uploaded: '',
      cover: '', language: 'zh', mediaKind: 'novel' };
  }

  function recommended(doc) {
    const items = new Map();
    const updates = new Map();
    for (const row of doc.querySelectorAll('.book-all-list li.column-2')) {
      const href = row.querySelector('a.name')?.getAttribute('href');
      if (href) updates.set(href, { author: text(row, '.author'), count: wordCount(text(row, '.words')) });
    }
    for (const row of doc.querySelectorAll('.mod.recommend li, .mod.column-list li, .mod.block .column-list li, .mod.block .recommend li')) {
      const link = row.querySelector('.name a, h4 a') || row.querySelector('li > a');
      if (!link) continue;
      const category = text(link, 'span').replace(/^\[|\]$/g, '');
      link.querySelector('span')?.remove();
      const update = updates.get(link.getAttribute('href'));
      const author = text(row, 'h4 span, li > span').replace(/^\[|\]$/g, '').trim() || update?.author;
      const item = book(link, author, category, text(row, '.summary'), update?.count);
      if (item && !items.has(item.id)) items.set(item.id, item);
    }
    if (!items.size) throw Park.error('PARSE', '列表解析失败');
    return { items: [...items.values()], page: 1, hasNext: false };
  }

  function pageCount(doc, page) {
    const match = text(doc, '.pagelistbox').match(/第\s*(\d+)\s*\/\s*(\d+)\s*页/);
    if (!match || Number(match[1]) !== page || Number(match[2]) < page) throw Park.error('PARSE', '分页解析失败');
    return Number(match[2]);
  }

  function listing(doc, page, category, search = false) {
    const items = [];
    for (const row of doc.querySelectorAll('.book-all-list li.column-2')) {
      const author = text(row, '.info').match(/作者[：:]\s*(.*?)(?:\s*字数[：:]|$)/)?.[1]?.trim();
      const item = book(row.querySelector('a.name'), author, category, '', wordCount(text(row, '.words')));
      if (!item) throw Park.error('PARSE', '列表解析失败');
      item.badge = text(row, '.right > span');
      items.push(item);
    }
    if (!items.length) {
      if (search && doc.body.textContent.includes('搜索无结果')) return { items, page, hasNext: false };
      throw Park.error('PARSE', '列表解析失败');
    }
    const totalPages = pageCount(doc, page);
    return { items, page, totalPages, hasNext: page < totalPages };
  }

  function directory(doc, path, page, total) {
    const lists = [...doc.querySelectorAll('.chapter-list')];
    const list = lists.find(section => text(section, 'h4').endsWith('章节列表'));
    const chapters = [];
    for (const link of list?.querySelectorAll('li a[href]') || []) {
      const href = link.getAttribute('href');
      const id = href.slice(path.length).match(/^([1-9]\d{0,11})\.html$/)?.[1];
      const title = Park.html.text(link);
      if (!href.startsWith(path) || !id || !title) throw Park.error('PARSE', '小说目录为空或受限');
      chapters.push({ id, title });
    }
    if (!chapters.length || (page < total && chapters.length !== 20)) throw Park.error('PARSE', '小说目录为空或受限');
    return chapters;
  }

  function chapterPart(doc, chapterId, page, expected) {
    const title = text(doc, 'h1.page-title');
    const links = [...doc.querySelectorAll('.chapterPages a')];
    const total = links.length || 1;
    if (total > 200 || (expected && (expected.title !== title || expected.total !== total)) ||
        links.some((link, index) => link.getAttribute('href') !== `${chapterId}_${index + 1}.html`) ||
        (links.length && !links[page - 1]?.classList.contains('curr'))) {
      throw Park.error('PARSE', '分页解析失败');
    }
    const nodes = [...doc.querySelectorAll('.page-content > p')];
    const paragraphs = nodes.flatMap(node => Park.html.paragraphs(node));
    if (!title || !paragraphs.length) {
      if (/请先登录|登录后阅读|付费阅读/.test(doc.body.textContent)) throw Park.error('LOGIN_REQUIRED', '请先登录');
      throw Park.error('PARSE', '小说正文为空或受限');
    }
    const continued = !/^(?:\s|&nbsp;|<br\b)/i.test(nodes[0].innerHTML);
    const endsParagraph = /<br\s*\/?>[\s\u00a0]*(?:&nbsp;)*$/i.test(nodes[nodes.length - 1].innerHTML);
    return { title, total, paragraphs, continued, endsParagraph };
  }

  Park.register({
    key: 'mumu', name: '目目小说', version: '0.1.8', minAppVersion: '0.9.2',
    type: 'novel', category: 'novel', language: 'zh', color: '#30795C',
    description,
    i18n: Object.fromEntries(Object.entries(translations).map(([locale, values]) =>
      [locale, Object.fromEntries(labels.map((label, index) => [label, values[index]]))])),
    homepage: originFor(defaultDomain), domains,
    settings: [
      { key: 'mirror', label: '访问线路', type: 'select', default: 'speed', values: [
        { value: 'speed', label: '自动测速（推荐）' }, { value: 'auto', label: '自动故障切换' },
        ...domains.map(value => ({ value, label: 'www.' + value })),
      ] },
      { key: 'speedCacheMinutes', label: '测速缓存时间', type: 'select', default: '30',
        values: cacheMinutes.map((minutes, index) => ({ value: String(minutes), label: cacheLabels[index] })) },
    ],
    network: { mode: 'native', headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
    } },
    linkPatterns: domains.map(domain => `(?:www\\.)?${domain.replace('.', '\\.')}/\\d+/([1-9]\\d{0,11})(?:_\\d+)?/`),
    idPattern: '^[1-9]\\d{0,11}$',
    defaultFeed: 'recommended',
    feeds: [{ key: 'recommended', label: '推荐' }, ...sorts.map((key, index) => ({
      key, label: ['月人气', '总人气', '最新', '新书', '字数'][index], options,
    }))],

    async feed(key, { page = 1, options = {} } = {}) {
      if (key === 'recommended') return withMirror(this, async (read, origin, home) => home || recommended(await read('/')));
      const category = String(options.category ?? '0');
      const status = String(options.status ?? '0');
      if (!sorts.includes(key) || !/^[0-7]$/.test(category) || !/^[0-2]$/.test(status) || !NUMBER.test(String(page))) {
        throw Park.error('CONFIG', '筛选参数无效');
      }
      return withMirror(this, async read => {
        const doc = await read(`/shuku/${category}-${key}-${status}-${page}.html`);
        return listing(doc, Number(page), category === '0' ? '' : categories[category]);
      });
    },

    async search({ keyword, page = 1 }) {
      const query = String(keyword || '').trim();
      if (!query) return { items: [], page, hasNext: false };
      if (!NUMBER.test(String(page))) throw Park.error('CONFIG', '筛选参数无效');
      const body = `objectType=2&type=articlename&s=${encodeKeyword(query)}&page=${page}`;
      return withMirror(this, async read => listing(await read('/s.php', body), Number(page), '', true));
    },

    async detail(value) {
      const id = String(value);
      const path = bookPath(id);
      return withMirror(this, async (read, origin) => {
        const doc = await read(path);
        const title = text(doc, '.detail h1');
        const info = Park.html.paragraphs(doc.querySelector('.detail .info'));
        const field = label => info.find(line => line.startsWith(label))?.slice(label.length).trim() || '';
        const author = field('作者：');
        const count = wordCount(info.find(line => /^字数[：:]/.test(line)) || '');
        const total = pageCount(doc, 1);
        if (!title || total > 500) throw Park.error('PARSE', '小说目录为空或受限');
        const first = directory(doc, path, 1, total);
        const rest = await Park.utils.mapLimit(Array.from({ length: total - 1 }, (_, index) => index + 2), 3, async page => {
          const next = await read(`${path.slice(0, -1)}_${page}/`);
          if (pageCount(next, page) !== total) throw Park.error('PARSE', '分页解析失败');
          return directory(next, path, page, total);
        });
        const chapters = [];
        const seen = new Set();
        for (const group of [first, ...rest]) {
          const previous = seen.size;
          for (const chapter of group) {
            if (seen.has(chapter.id)) continue;
            seen.add(chapter.id);
            chapters.push(chapter);
          }
          if (seen.size === previous) throw Park.error('PARSE', '分页解析失败');
        }
        const description = Park.html.paragraphs(doc.querySelector('.book-intro .bd')).join('\n');
        return { id, title, url: origin + path, cover: '', language: 'zh', mediaKind: 'novel',
          authors: author ? [author] : [], category: field('类型：'), description, subtitle: count || description,
          badge: text(doc, '.detail .status').replace(/\.+$/, ''), tags: [], uploaded: '', chapters };
      });
    },

    async textChapter(id, chapterId) {
      if (!NUMBER.test(String(chapterId))) throw Park.error('NOT_FOUND', '章节编号无效');
      const base = bookPath(id) + chapterId;
      return withMirror(this, async read => {
        const first = chapterPart(await read(base + '.html'), chapterId, 1);
        const rest = await Park.utils.mapLimit(Array.from({ length: first.total - 1 }, (_, index) => index + 2), 3, async page =>
          chapterPart(await read(`${base}_${page}.html`), chapterId, page, first));
        const paragraphs = first.paragraphs;
        let endsParagraph = first.endsParagraph;
        for (const part of rest) {
          if (!endsParagraph && part.continued) paragraphs[paragraphs.length - 1] += part.paragraphs.shift();
          paragraphs.push(...part.paragraphs);
          endsParagraph = part.endsParagraph;
        }
        return { title: first.title, paragraphs };
      });
    },
  });
})();
