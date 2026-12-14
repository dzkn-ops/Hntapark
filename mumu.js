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
    '自动测速（推荐）', '自动故障切换', '测速缓存时间', ...cacheLabels, '搜索方式', '作者全名', '输入书名或关键词，按作者搜索请填写完整笔名'];
  const translations = {
    'zh-Hant': ['目目小說', '中文小說，支援推薦、分類篩選、搜尋和分章閱讀',
      '玄幻奇幻', '仙俠武俠', '都市言情', '穿越歷史', '科幻靈異', '藏經閣', '其他類別',
      '狀態', '連載中', '已完本', '月人氣', '總人氣', '新書', '字數',
      '關鍵詞含有 GBK 不支援的字元', '清單解析失敗', '分頁解析失敗', '小說目錄為空或受限', '請先登入', '存取線路',
      '自動測速（推薦）', '自動故障切換', '測速快取時間', '10 分鐘', '30 分鐘', '60 分鐘', '6 小時',
      '搜尋方式', '作者全名', '輸入書名或關鍵詞，按作者搜尋請填寫完整筆名'],
    en: ['Mumu Novels', 'Chinese novels with recommendations, filters, search and chapter reading',
      'Fantasy', 'Martial arts', 'Urban romance', 'History & time travel', 'Sci-fi & supernatural', 'Archives', 'Other',
      'Status', 'Ongoing', 'Completed', 'Monthly hits', 'All-time hits', 'New books', 'Word count',
      'The query contains characters not supported by GBK', 'Cannot read the list', 'Cannot read page numbers', 'Chapter list empty or restricted', 'Sign in first', 'Mirror',
      'Fastest mirror (recommended)', 'Automatic failover', 'Speed test cache duration', '10 minutes', '30 minutes', '60 minutes', '6 hours',
      'Search by', 'Exact author', 'Enter a title or keyword. For author search, enter the full pen name.'],
    ja: ['目目小説', '中国語小説のおすすめ、絞り込み、検索、章別閲覧',
      'ファンタジー', '仙侠・武侠', '現代恋愛', '歴史・転生', 'SF・怪奇', '蔵書', 'その他',
      '状態', '連載中', '完結', '月間人気', '累計人気', '新刊', '文字数',
      'GBK 非対応の文字が含まれています', '一覧を解析できません', 'ページ番号を解析できません', '目次が空か制限されています', 'ログインしてください', '接続先',
      '速度測定で選択（推奨）', '障害時に自動切替', '測定結果の保存期間', '10 分', '30 分', '60 分', '6 時間',
      '検索方法', '作者名の完全一致', '書名かキーワードを入力。作者検索にはペンネーム全体を入力してください。'],
    ko: ['무무 소설', '추천, 필터, 검색 및 회차별 읽기를 지원하는 중국어 소설',
      '판타지', '무협', '현대 로맨스', '역사와 시간 여행', 'SF와 초자연', '서고', '기타',
      '상태', '연재 중', '완결', '월간 인기', '누적 인기', '신작', '글자 수',
      'GBK가 지원하지 않는 문자가 있습니다', '목록 분석 실패', '페이지 분석 실패', '목차가 비었거나 제한됨', '먼저 로그인하세요', '접속 서버',
      '자동 속도 측정(권장)', '장애 시 자동 전환', '속도 측정 캐시 시간', '10분', '30분', '60분', '6시간',
      '검색 방식', '정확한 작가명', '제목이나 키워드를 입력하세요. 작가 검색에는 필명 전체를 입력하세요.'],
    es: ['Novelas Mumu', 'Novelas en chino con recomendaciones, filtros, búsqueda y lectura por capítulos',
      'Fantasía', 'Artes marciales', 'Romance urbano', 'Historia y viajes en el tiempo', 'Ciencia ficción y misterio', 'Archivo', 'Otros',
      'Estado', 'En curso', 'Finalizado', 'Visitas del mes', 'Visitas totales', 'Novedades', 'Palabras',
      'La búsqueda incluye caracteres no compatibles con GBK', 'No se pudo leer la lista', 'Error de paginación', 'Índice vacío o restringido', 'Inicia sesión primero', 'Servidor',
      'Servidor más rápido (recomendado)', 'Cambio automático en caso de fallo', 'Duración de la caché de velocidad', '10 minutos', '30 minutos', '60 minutos', '6 horas',
      'Buscar por', 'Nombre exacto del autor', 'Busca por título o palabra clave. Para buscar por autor, escribe el seudónimo completo.'],
    ru: ['Романы Mumu', 'Китайские романы с рекомендациями, фильтрами, поиском и чтением по главам',
      'Фэнтези', 'Боевые искусства', 'Городская романтика', 'История и путешествия во времени', 'Фантастика и мистика', 'Архив', 'Прочее',
      'Статус', 'Выходит', 'Завершено', 'За месяц', 'За всё время', 'Новинки', 'Объём',
      'Запрос содержит символы вне GBK', 'Ошибка чтения списка', 'Ошибка разбора страниц', 'Оглавление пусто или недоступно', 'Сначала войдите', 'Зеркало',
      'Самое быстрое зеркало (рекомендуется)', 'Автопереход при сбое', 'Срок хранения замеров', '10 минут', '30 минут', '60 минут', '6 часов',
      'Искать по', 'Точное имя автора', 'Введите название или ключевое слово. Для поиска автора укажите полный псевдоним.'],
    ar: ['روايات مومو', 'روايات صينية مع توصيات وتصفية وبحث وقراءة حسب الفصل',
      'فانتازيا', 'فنون قتالية', 'رومانسية معاصرة', 'تاريخ وسفر عبر الزمن', 'خيال علمي وظواهر خارقة', 'الأرشيف', 'أخرى',
      'الحالة', 'مستمرة', 'مكتملة', 'زيارات الشهر', 'إجمالي الزيارات', 'كتب جديدة', 'عدد الكلمات',
      'يحتوي البحث على أحرف لا يدعمها GBK', 'تعذرت قراءة القائمة', 'تعذرت قراءة أرقام الصفحات', 'الفهرس فارغ أو مقيّد', 'سجل الدخول أولاً', 'الخادم',
      'أسرع خادم (موصى به)', 'تبديل تلقائي عند الفشل', 'مدة حفظ نتائج السرعة', '10 دقائق', '30 دقيقة', '60 دقيقة', '6 ساعات',
      'طريقة البحث', 'اسم المؤلف الكامل', 'أدخل العنوان أو كلمة مفتاحية. للبحث عن مؤلف أدخل اسمه الأدبي الكامل.'],
  };
  const options = [
    { key: 'category', label: '分类', type: 'select', default: '0',
      values: categories.map((label, index) => ({ label, value: String(index) })) },
    { key: 'status', label: '状态', type: 'select', default: '0', dynamic: true, dependsOn: ['category'], values: [] },
  ];
  const wordBands = [
    ['short', '不足 1 万字', 0, 1], ['1-5', '1–5 万字', 1, 5], ['5-10', '5–10 万字', 5, 10],
    ['10-30', '10–30 万字', 10, 30], ['30-50', '30–50 万字', 30, 50],
    ['50-100', '50–100 万字', 50, 100], ['long', '100 万字及以上', 100, Infinity],
  ];
  const filterFields = [
    { key: 'minWords', label: '最低字数（万字）', type: 'number', default: 0 },
    { key: 'maxWords', label: '最高字数（万字）', type: 'number', default: 0 },
    { key: 'excludeTitles', label: '排除书名关键词（逗号分隔）', type: 'text', default: '' },
    { key: 'excludeAuthors', label: '排除作者（逗号分隔）', type: 'text', default: '' },
    { key: 'hideUnknown', label: '隐藏未知作者', type: 'switch', default: false },
  ];
  const filterTargets = [
    ['filterSearch', '过滤搜索结果'], ['filterHome', '过滤首页推荐'], ['filterLibrary', '过滤分类与新书'],
    ['filterRankings', '过滤人气与字数榜'], ['filterSubscriptions', '过滤关键词订阅'],
  ];
  labels.push('仅匹配书名', '字数范围', '本次忽略长期规则', '最低字数不能大于最高字数',
    ...filterFields.map(field => field.label), ...filterTargets.map(([, label]) => label), ...wordBands.map(([, label]) => label));
  const filterTranslations = {
    'zh-Hant': ['僅比對書名', '字數範圍', '本次忽略長期規則', '最低字數不能大於最高字數',
      '最低字數（萬字）', '最高字數（萬字）', '排除書名關鍵詞（逗號分隔）', '排除作者（逗號分隔）', '隱藏未知作者',
      '過濾搜尋結果', '過濾首頁推薦', '過濾分類與新書', '過濾人氣與字數榜', '過濾關鍵詞訂閱'],
    en: ['Title matches only', 'Word count', 'Ignore saved rules for this search', 'Minimum exceeds maximum word count',
      'Minimum (10,000 words)', 'Maximum (10,000 words)', 'Exclude title terms (comma-separated)', 'Exclude authors (comma-separated)', 'Hide unknown authors',
      'Filter search results', 'Filter recommendations', 'Filter categories and new books', 'Filter popularity and length charts', 'Filter keyword subscriptions'],
    ja: ['書名のみ一致', '文字数の範囲', '今回だけ保存済みの条件を無視', '最小文字数が最大文字数を超えています',
      '最小文字数（万字）', '最大文字数（万字）', '除外する書名の語句（コンマ区切り）', '除外する作者（コンマ区切り）', '作者不明を非表示',
      '検索結果を絞り込む', 'おすすめを絞り込む', '分類と新刊を絞り込む', '人気・文字数ランキングを絞り込む', 'キーワード購読を絞り込む'],
    ko: ['제목만 일치', '글자 수 범위', '이번 검색에서 저장된 규칙 무시', '최소 글자 수가 최대 글자 수를 초과합니다',
      '최소 글자 수(만 자)', '최대 글자 수(만 자)', '제외할 제목 단어(쉼표 구분)', '제외할 작가(쉼표 구분)', '작자 미상 숨기기',
      '검색 결과 필터', '추천 필터', '분류 및 신작 필터', '인기 및 분량 순위 필터', '키워드 구독 필터'],
    es: ['Solo títulos', 'Extensión', 'Ignorar reglas guardadas esta vez', 'El mínimo supera el máximo',
      'Mínimo (10.000 palabras)', 'Máximo (10.000 palabras)', 'Excluir términos del título (con comas)', 'Excluir autores (con comas)', 'Ocultar autores desconocidos',
      'Filtrar búsquedas', 'Filtrar recomendaciones', 'Filtrar categorías y novedades', 'Filtrar listas de popularidad y extensión', 'Filtrar suscripciones por palabra clave'],
    ru: ['Только по названию', 'Объём', 'Игнорировать сохранённые правила для этого поиска', 'Минимум больше максимума',
      'Минимум (10 тыс. слов)', 'Максимум (10 тыс. слов)', 'Исключить слова в названии (через запятую)', 'Исключить авторов (через запятую)', 'Скрыть неизвестных авторов',
      'Фильтр поиска', 'Фильтр рекомендаций', 'Фильтр категорий и новинок', 'Фильтр рейтингов', 'Фильтр подписок по ключевым словам'],
    ar: ['مطابقة العنوان فقط', 'نطاق عدد الكلمات', 'تجاهل القواعد المحفوظة لهذا البحث', 'الحد الأدنى أكبر من الحد الأقصى',
      'الأدنى (١٠ آلاف كلمة)', 'الأقصى (١٠ آلاف كلمة)', 'استبعاد كلمات العنوان (بفواصل)', 'استبعاد مؤلفين (بفواصل)', 'إخفاء المؤلفين المجهولين',
      'تصفية البحث', 'تصفية التوصيات', 'تصفية التصنيفات والجديد', 'تصفية قوائم الشعبية والطول', 'تصفية اشتراكات الكلمات'],
  };
  for (const [locale, values] of Object.entries(filterTranslations)) {
    const bands = locale === 'zh-Hant' ? wordBands.map(([, label]) => label.replace('万', '萬'))
      : ['< 10k', '10k–50k', '50k–100k', '100k–300k', '300k–500k', '500k–1M', '≥ 1M'];
    translations[locale].push(...values, ...bands);
  }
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
      const read = async (path, body, timeout) => {
        if (failure) throw failure;
        try {
          return await documentAt(source, origin, path, body, timeout);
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

  const bookInfo = new WeakMap();

  function rawWords(value) {
    const words = Number(value.match(/^字数[：:]\s*(\d+)$/)?.[1]);
    return Number.isSafeInteger(words) ? words : null;
  }

  function wordCount(words) {
    if (words == null) return '';
    return words < 10000 ? `${words} 字` : `${Math.round(words / 100) / 100} 万字`;
  }

  function book(link, author = '', category = '', subtitle = '', words = null) {
    const href = link?.getAttribute('href') || '';
    const id = href.match(/^\/\d+\/([1-9]\d{0,11})\/$/)?.[1];
    if (!id || href !== bookPath(id)) return null;
    const title = Park.html.text(link);
    if (!title) return null;
    const count = wordCount(words);
    const authors = author ? [count ? `${author} · ${count}` : author] : [];
    const summary = author || !count ? subtitle : [count, subtitle].filter(Boolean).join('\n');
    const item = { id, title, authors, category, subtitle: summary, tags: [], uploaded: '',
      cover: '', language: 'zh', mediaKind: 'novel' };
    bookInfo.set(item, { author, words });
    return item;
  }

  function recommended(doc) {
    const items = new Map();
    const updates = new Map();
    for (const row of doc.querySelectorAll('.book-all-list li.column-2')) {
      const href = row.querySelector('a.name')?.getAttribute('href');
      if (href) updates.set(href, { author: text(row, '.author'), words: rawWords(text(row, '.words')) });
    }
    for (const row of doc.querySelectorAll('.mod.recommend li, .mod.column-list li, .mod.block .column-list li, .mod.block .recommend li')) {
      const link = row.querySelector('.name a, h4 a') || row.querySelector('li > a');
      if (!link) continue;
      const category = text(link, 'span').replace(/^\[|\]$/g, '');
      link.querySelector('span')?.remove();
      const update = updates.get(link.getAttribute('href'));
      const author = text(row, 'h4 span, li > span').replace(/^\[|\]$/g, '').trim() || update?.author;
      const item = book(link, author, category, text(row, '.summary'), update?.words);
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

  function authorName(row) {
    return text(row, '.info').match(/作者[：:]\s*(.*?)(?:\s*字数[：:]|$)/)?.[1]?.trim() || '';
  }

  function listItems(doc, category = '') {
    const items = new Map();
    for (const row of doc.querySelectorAll('.book-all-list li.column-2')) {
      const item = book(row.querySelector('a.name'), authorName(row), category, '', rawWords(text(row, '.words')));
      if (!item) throw Park.error('PARSE', '列表解析失败');
      item.badge = text(row, '.right > span');
      if (!items.has(item.id)) items.set(item.id, item);
    }
    return [...items.values()];
  }

  function listing(doc, page, category, search = false) {
    const items = listItems(doc, category);
    if (!items.length) {
      if (search && doc.body.textContent.includes('搜索无结果')) return { items, page, hasNext: false };
      throw Park.error('PARSE', '列表解析失败');
    }
    const totalPages = pageCount(doc, page);
    return { items, page, totalPages, hasNext: page < totalPages };
  }

  const normalize = value => String(value ?? '').normalize('NFKC').trim().toLowerCase();
  const terms = value => normalize(value).split(/[,、;،\r\n]+/).map(term => term.trim()).filter(Boolean);
  const unknownAuthors = new Set(['', '不详', '佚名', '未知', '无名氏', '作者不详', '匿名', 'unknown']);

  function wordLimit(value) {
    const input = normalize(value);
    if (!input) return 0;
    const words = Math.round(Number(input) * 10000);
    if (!/^\d+(?:\.\d{1,4})?$/.test(input) || !Number.isSafeInteger(words)) throw Park.error('CONFIG', '筛选参数无效');
    return words;
  }

  function resultFilter(config, target, filters = {}, query = '') {
    const saved = config[target] && !filters.ignoreSaved ? config : {};
    const titleOnly = filters.scope === 'title' || saved.titleOnly;
    const needle = titleOnly && filters.scope !== 'author' ? normalize(query) : '';
    const titles = [...new Set([...terms(saved.excludeTitles), ...terms(filters.excludeTitles)])];
    const authors = new Set([...terms(saved.excludeAuthors), ...terms(filters.excludeAuthors)]);
    const hideUnknown = saved.hideUnknown || filters.hideUnknown;
    const range = filters.wordRange || 'any';
    const band = wordBands.find(([key]) => key === range);
    if (!band && range !== 'any') throw Park.error('CONFIG', '筛选参数无效');
    const minimum = Math.max(wordLimit(saved.minWords), wordLimit(filters.minWords), band ? band[2] * 10000 : 0);
    const maximum = Math.min(wordLimit(saved.maxWords) || Infinity, wordLimit(filters.maxWords) || Infinity,
      band ? band[3] * 10000 - 1 : Infinity);
    if (minimum > maximum) throw Park.error('CONFIG', '最低字数不能大于最高字数');
    const limitWords = minimum > 0 || maximum < Infinity;
    if (!needle && !titles.length && !authors.size && !hideUnknown && !limitWords) return null;
    return item => {
      const { author, words } = bookInfo.get(item);
      if (limitWords && (words == null || words < minimum || words > maximum)) return false;
      const name = normalize(author);
      if (authors.has(name) || (hideUnknown && unknownAuthors.has(name))) return false;
      const title = normalize(item.title);
      return title.includes(needle) && !titles.some(term => title.includes(term));
    };
  }

  function resumePosition(cursor, page) {
    if (!cursor) return { next: page, seen: [] };
    if (typeof cursor === 'string' && cursor.length <= 3500) {
      try {
        const position = JSON.parse(cursor);
        if (Number.isSafeInteger(position.next) && NUMBER.test(String(position.next)) &&
            Array.isArray(position.seen) && position.seen.length <= 180 &&
            position.seen.every(id => typeof id === 'string' && NUMBER.test(id))) return position;
      } catch (_) {}
    }
    throw Park.error('CONFIG', '分页参数无效');
  }

  async function filteredPage(load, page, cursor, matches, size, maxPages = 4) {
    if (!matches) return load(page);
    const position = resumePosition(cursor, page);
    const seen = new Set(position.seen);
    const items = [];
    let next = position.next;
    for (let attempt = 0; attempt < maxPages && items.length < size; attempt++) {
      let batch;
      try {
        batch = await load(next, attempt ? 5000 : undefined);
      } catch (error) {
        if (!attempt || !canSwitch(error)) throw error;
        break;
      }
      const accepted = batch.items.filter(item => !seen.has(item.id) && matches(item));
      const take = Math.min(accepted.length, size - items.length);
      for (const item of accepted.slice(0, take)) {
        items.push(item);
        seen.add(item.id);
      }
      if (take < accepted.length) break;
      if (!batch.hasNext) return { items, page, hasNext: false };
      next++;
    }
    return { items, page, hasNext: true, cursor: JSON.stringify({ next, seen: [...seen].slice(-180) }) };
  }

  function relatedBooks(doc, id) {
    const items = new Map();
    for (const section of doc.querySelectorAll('.column-list')) {
      if (!/^类似.+的小说推荐$/.test(text(section, 'h4'))) continue;
      for (const link of section.querySelectorAll('.name a[href]')) {
        const item = book(link);
        if (item && item.id !== id && !items.has(item.id)) items.set(item.id, item);
      }
    }
    return [...items.values()];
  }

  function shelfStatuses(doc, feed, category, status) {
    const group = [...doc.querySelectorAll('.book-all-list .filter')]
      .find(node => /^是否完结[：:]/.test(text(node, 'span')));
    if (!group) throw Park.error('PARSE', '分类列表解析失败');
    const choices = new Map();
    const prefix = `/shuku/${category}-${feed}-`;
    for (const link of group.querySelectorAll('a[href]')) {
      const href = link.getAttribute('href');
      const value = href.slice(prefix.length).match(/^([012])-1\.html$/)?.[1];
      const label = Park.html.text(link);
      if (href.startsWith(prefix) && value && label) choices.set(value, label);
    }
    if (!choices.has(status) || group.querySelector('a.current')?.getAttribute('href') !== `${prefix}${status}-1.html`) {
      throw Park.error('PARSE', '分类列表解析失败');
    }
    return [...choices].map(([value, label]) => ({ value, label }));
  }

  const authorCache = Park.utils.lruMap(2);
  async function authorBooks(source, name) {
    const path = '/author.php?author=' + encodeKeyword(name);
    return withMirror(source, async (read, origin) => {
      const key = origin + path;
      const cached = authorCache.get(key);
      if (cached && Date.now() - cached.time < 120000) return cached.items;
      const doc = await read(path);
      const list = doc.querySelector('.book-all-list .bd ul');
      if (!list || text(doc, 'h1.page-title').toLowerCase() !== (name + '作品集').toLowerCase() || doc.querySelector('.nextPage')) {
        throw Park.error('PARSE', '列表解析失败');
      }
      const items = listItems(doc);
      if (!items.length && list.querySelector('li')) throw Park.error('PARSE', '列表解析失败');
      authorCache.set(key, { time: Date.now(), items });
      return items;
    });
  }

  const statusCodes = new Map([['连载中', '1'], ['已完结', '2'], ['已完本', '2']]);
  function authorStatuses(items) {
    const choices = new Map([['0', '全部']]);
    for (const item of items) {
      const code = statusCodes.get(item.badge);
      if (code) choices.set(code, item.badge);
    }
    return [...choices].map(([value, label]) => ({ value, label }));
  }

  function keywordBody(query, page) {
    return `objectType=2&type=articlename&s=${encodeKeyword(query)}&page=${page}`;
  }

  function suggestions(doc, query) {
    const needle = query.toLowerCase();
    const matches = new Map();
    const add = (keyword, subtitle) => {
      const key = keyword.toLowerCase();
      if (keyword.length <= 256 && key.includes(needle) && !matches.has(key)) {
        matches.set(key, { keyword, label: keyword, subtitle });
      }
    };
    for (const row of doc.querySelectorAll('.book-all-list li.column-2')) {
      const item = book(row.querySelector('a.name'));
      if (!item) continue;
      const author = authorName(row);
      add(item.title, author);
      if (author) add(author, '作者');
    }
    return [...matches.values()].sort((left, right) =>
      Number(right.keyword.toLowerCase().startsWith(needle)) - Number(left.keyword.toLowerCase().startsWith(needle))
    ).slice(0, 20);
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
    key: 'mumu', name: '目目小说', version: '0.1.10', minAppVersion: '0.9.2',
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
      { key: 'titleOnly', label: '仅匹配书名', type: 'switch', default: false },
      ...filterFields,
      ...filterTargets.map(([key, label]) => ({ key, label, type: 'switch', default: key === 'filterSearch' })),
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
    searchHint: '输入书名或关键词，按作者搜索请填写完整笔名',
    searchFilters: [
      { key: 'scope', label: '搜索方式', type: 'select', default: 'keyword', values: [
        { value: 'keyword', label: '关键词' }, { value: 'title', label: '仅匹配书名' }, { value: 'author', label: '作者全名' },
      ] },
      { key: 'status', label: '状态', type: 'select', default: '0', dynamic: true,
        dependsOn: ['scope'], keywordDependent: true, values: [] },
      { key: 'wordRange', label: '字数范围', type: 'select', default: 'any', values: [
        { value: 'any', label: '不限' }, ...wordBands.map(([value, label]) => ({ value, label })),
      ] },
      ...filterFields,
      { key: 'ignoreSaved', label: '本次忽略长期规则', type: 'switch', default: false },
    ],

    async filterOptions({ scope, feed, filter, values, keyword }) {
      if (filter !== 'status') throw Park.error('CONFIG', '筛选参数无效');
      if (scope === 'feed' && sorts.includes(feed) && /^[0-7]$/.test(values.category)) {
        const category = values.category;
        return withMirror(this, async read => {
          const doc = await read(`/shuku/${category}-${feed}-0-1.html`);
          return shelfStatuses(doc, feed, category, '0');
        });
      }
      if (scope === 'search') {
        const query = String(keyword || '').trim();
        if (values.scope === 'keyword' || values.scope === 'title' || !query) return authorStatuses([]);
        if (values.scope === 'author') return authorStatuses(await authorBooks(this, query));
      }
      throw Park.error('CONFIG', '筛选参数无效');
    },

    async feed(key, { page = 1, cursor, options = {} } = {}) {
      if (key === 'recommended') {
        const matches = resultFilter(this.config, 'filterHome');
        const home = await withMirror(this, async (read, origin, preview) => preview || recommended(await read('/')));
        return matches ? { ...home, items: home.items.filter(matches) } : home;
      }
      const category = String(options.category ?? '0');
      const status = String(options.status ?? '0');
      if (!sorts.includes(key) || !/^[0-7]$/.test(category) || !/^[0-2]$/.test(status) || !NUMBER.test(String(page))) {
        throw Park.error('CONFIG', '筛选参数无效');
      }
      const ranking = category === '0' && ['monthvisit', 'allvisit', 'size'].includes(key);
      const matches = resultFilter(this.config, ranking ? 'filterRankings' : 'filterLibrary');
      return withMirror(this, read => filteredPage(async (sourcePage, timeout) => {
        const doc = await read(`/shuku/${category}-${key}-${status}-${sourcePage}.html`, undefined, timeout);
        if (status !== '0') shelfStatuses(doc, key, category, status);
        return listing(doc, sourcePage, category === '0' ? '' : categories[category]);
      }, Number(page), cursor, matches, 20));
    },

    async searchSuggestions(keyword) {
      const query = String(keyword || '').trim();
      if (query.length < 2 || query.length > 128 || /^[\x00-\x7f]{2}$/.test(query) || /https?:\/\//i.test(query)) return [];
      const selected = this.config.mirror;
      const saved = this.store.get('lastMirror');
      const domain = selected === 'speed' || selected === 'auto' ? (domains.includes(saved) ? saved : defaultDomain) : selected;
      if (!domains.includes(domain)) return [];
      try {
        const doc = await documentAt(this, originFor(domain), '/s.php', keywordBody(query, 1), 3000);
        return suggestions(doc, query);
      } catch (error) {
        if (error.code === 'CANCELLED') throw error;
        return [];
      }
    },

    async search({ keyword, page = 1, cursor, filters = {} }) {
      const query = String(keyword || '').trim();
      if (!query) return { items: [], page, hasNext: false };
      const scope = filters.scope ?? 'keyword';
      const status = String(filters.status ?? '0');
      if (!NUMBER.test(String(page)) || !['keyword', 'title', 'author'].includes(scope) || !/^[012]$/.test(status)) {
        throw Park.error('CONFIG', '筛选参数无效');
      }
      const subscription = filters.fromSubscription === true;
      const matches = resultFilter(this.config, subscription ? 'filterSubscriptions' : 'filterSearch', filters, query);
      if (scope !== 'author') {
        if (status !== '0') throw Park.error('CONFIG', '筛选参数无效');
        return withMirror(this, read => filteredPage(async (sourcePage, timeout) => {
          const body = keywordBody(query, sourcePage);
          return listing(await read('/s.php', body, timeout), sourcePage, '', true);
        }, Number(page), cursor, matches, 30, subscription ? 1 : 4));
      }
      const books = await authorBooks(this, query);
      if (!authorStatuses(books).some(choice => choice.value === status)) throw Park.error('CONFIG', '筛选参数无效');
      const filtered = books.filter(item => (status === '0' || statusCodes.get(item.badge) === status) && (!matches || matches(item)));
      const start = (Number(page) - 1) * 30;
      return { items: filtered.slice(start, start + 30), page: Number(page), total: filtered.length,
        totalPages: Math.ceil(filtered.length / 30), hasNext: start + 30 < filtered.length };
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
        const count = wordCount(rawWords(info.find(line => /^字数[：:]/.test(line)) || ''));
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
          ...(author ? { authorSearch: { keyword: author, filters: { scope: 'author' } } } : {}),
          badge: text(doc, '.detail .status').replace(/\.+$/, ''), tags: [], uploaded: '', chapters,
          related: relatedBooks(doc, id) };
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

  if (typeof Park.enableUpdateSubscriptions === 'function') {
    Park.enableUpdateSubscriptions(Park.__pending, { searchFilters: { fromSubscription: true }, dimensions: [
      { key: 'work', label: '作品连载', hint: '作品编号或详情链接' },
      { key: 'search', label: '搜索关键词', hint: '输入作品、作者或话题关键词' },
    ] });
  }
})();
