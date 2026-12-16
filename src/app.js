const $ = (selector) => document.querySelector(selector);
const main = $('#main'),
  header = $('#header'),
  dialog = $('#dialog'),
  esc = escapeHtml;
const levels = ['B1', 'B2', 'C1'];
const builtIn = ROWS.map(([id, word, level, ielts, priority, ...data]) => ({
  id,
  word,
  level,
  ielts,
  priority,
  ...Object.fromEntries(FIELDS.map((field, i) => [field, data[i]])),
  profile: data.at(-1),
}));
ROWS.length = 0;
const reading = builtIn.filter((w) => w.ielts).map((w) => (w.profile ? { ...w, ...w.profile } : w));
const byId = new Map(),
  topicNames = { ...TOPICS, own: 'Từ tự thêm' };
const searchIndex = new WeakMap();
let pool = [],
  page = 'home',
  expanded = false,
  session = null,
  paused = null,
  toastTimer;
const routes = { home: 'Trang chủ', library: 'Thư viện', progress: 'Tiến độ', settings: 'Cài đặt' };
const library = { query: '', level: '', topic: '', status: '', limit: 30 };
const getStudyVocabulary = () => pool;
const fmt = (n) => n.toLocaleString('vi-VN');
const goalLeft = () => Math.max(0, AppState.user.dailyGoal - AppState.user.todayLearnedCount);
const batchSize = () => Math.min(10, goalLeft() || AppState.user.dailyGoal);
const levelWords = () => pool.filter((w) => w.level === AppState.user.studyLevel);
const dueList = (words = pool) =>
  words
    .filter(due)
    .sort((a, b) => AppState.wordProgress[a.id].nextReview - AppState.wordProgress[b.id].nextReview);
const button = (act, label, style = 'btn', value = '', attrs = '') =>
  `<button type="button" class="${style}" data-act="${act}" data-value="${esc(value)}" ${attrs}>${label}</button>`;
const ib = (act, svg, label, value = '', style = '') =>
  button(act, icon(svg), 'ib ' + style, value, `aria-label="${esc(label)}" title="${esc(label)}"`);
const opts = (items, selected) =>
  Object.entries(items)
    .map(
      ([val, label]) =>
        `<option value="${esc(val)}" ${val === selected ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('');
const bar = (n, total) =>
  `<div class="bar" role="progressbar" aria-label="Tiến độ" aria-valuenow="${Math.min(n, total)}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${Math.min(100, (100 * n) / total)}%"></i></div>`;
function toast(msg) {
  const el = $('#toast');
  (dialog.open ? dialog : document.body).append(el);
  el.textContent = msg;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 3300);
}
function openDialog(title, body) {
  $('#toast').classList.remove('visible');
  document.body.append($('#toast'));
  dialog.innerHTML = `<div class="between"><h2 id="dialog-title">${title}</h2>${ib('close', 'close', 'Đóng')}</div>${body}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function closeDialog() {
  if (dialog.open) {
    dialog.close();
    AudioManager.stop();
  }
  const t = $('#toast');
  if (dialog.contains(t)) {
    t.classList.remove('visible');
    document.body.append(t);
  }
}
function applySettings() {
  const u = AppState.user,
    root = document.documentElement;
  Object.assign(root.dataset, { theme: u.theme, font: u.fontSize, reducedMotion: String(u.reducedMotion) });
  $('meta[name="theme-color"]').content = u.theme === 'dark' ? '#101b21' : '#f7f9fb';
}
function reindex() {
  pool = [...(AppState.user.studyFocus === 'ielts' ? reading : builtIn), ...AppState.customWords];
  byId.clear();
  for (const w of pool) byId.set(w.id, w);
}
function renderHeader() {
  const { xp, streak } = AppState.user;
  const nav = (key) =>
    button('go', icon(key) + routes[key], 'navlink', key, page === key ? 'aria-current="page"' : '');
  header.innerHTML = `<div class="wrap head">
    ${button('go', brand, 'brand', 'home', 'aria-label="LexiUp – Trang chủ"')}
    <nav aria-label="Điều hướng">${Object.keys(routes).map(nav).join('')}</nav>
    <div class="status">${button('go', flame + fmt(streak) + ' ngày', 'stat', 'progress', 'title="Chuỗi ngày học"')}${button('go', bolt + fmt(xp) + ' XP', 'stat', 'progress', 'title="Điểm kinh nghiệm"')}<span class="divider"></span>${ib('go', 'settings', 'Cài đặt', 'settings', page === 'settings' ? 'active' : '')}</div>
  </div>`;
}
// Keep browser Back and Forward within the most recent screens, including file://.
function rememberPage(dest, replace = false) {
  if (history.state?.lexiup === dest) return;
  try {
    history[replace ? 'replaceState' : 'pushState']({ lexiup: dest }, '');
  } catch {}
}
function go(dest, reset = false, fromHistory = false) {
  if (session) return askExit(dest);
  closeDialog();
  AudioManager.stop();
  if (dest === 'library' && library.topic === 'own' && !AppState.customWords.length) reset = true;
  if (reset) Object.assign(library, { query: '', topic: '', level: '', status: '', saved: false, limit: 30 });
  if (!fromHistory) rememberPage(dest, page === 'study' || page === 'summary');
  page = dest;
  checkDailyResetAndStreak();
  renderHeader();
  document.body.dataset.page = page;
  document.title = `${routes[page] || 'Buổi học'} · LexiUp`;
  ({ home: renderHome, library: renderLibrary, settings: renderSettings, progress: renderProgress })[
    page
  ]?.();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
function focusControl() {
  return `<label class="select deck">${icon('book', 18)}<select aria-label="Kho từ" id="focus">${opts({ ielts: 'IELTS Reading', all: 'Tất cả từ' }, AppState.user.studyFocus)}</select>${icon('down', 16)}</label>`;
}
function groupTopics() {
  const map = new Map();
  for (const w of levelWords()) {
    if (!map.has(w.topic)) map.set(w.topic, []);
    map.get(w.topic).push(w);
  }
  return Object.keys(topicNames)
    .filter((k) => map.has(k))
    .map((k) => {
      const words = map.get(k),
        seen = words.filter(boxOf).length;
      return { k, words, seen, due: words.filter(due).length };
    });
}
function renderHome() {
  const u = AppState.user,
    hour = new Date().getHours(),
    learned = u.todayLearnedCount;
  const greeting =
    hour < 5 || hour >= 18 ? 'Chào buổi tối!' : hour < 12 ? 'Chào buổi sáng!' : 'Chào buổi chiều!';
  const groups = groupTopics(),
    reviews = dueList().length;
  const fresh = groups.some((t) => t.words.length > t.seen);
  const hasLearned = pool.some(boxOf);
  const canResume = paused && paused.level === u.studyLevel && paused.focus === u.studyFocus;
  const cta = canResume
    ? 'Tiếp tục học'
    : !fresh
      ? 'Xem thư viện'
      : learned
        ? goalLeft()
          ? 'Học tiếp'
          : 'Học thêm'
        : 'Bắt đầu học';
  const secondary = reviews
    ? button('review', icon('review') + `Ôn tập (${reviews})`, 'btn ghost')
    : hasLearned
      ? button('practice', icon('review') + 'Ôn tự do', 'btn ghost')
      : u.placementLevel
        ? button('go', icon('library') + 'Thư viện', 'btn ghost', 'library')
        : button('test', icon('test') + 'Kiểm tra trình độ', 'btn ghost');
  main.innerHTML = `<section class="hero">
    ${$('#scene').innerHTML}
    <div class="intro"><h1>${greeting} ${hour >= 5 && hour < 18 ? sun : '<span class="moon" aria-hidden="true"></span>'}</h1>
    <div class="goal"><div class="between"><span>${goalLeft() ? 'Mục tiêu hôm nay' : 'Đã đạt mục tiêu'}</span><b>${learned} / ${u.dailyGoal} từ</b></div>${bar(learned, u.dailyGoal)}</div>
    <div class="actions">${button(canResume ? 'resume' : fresh ? 'learn' : 'go', cta + icon('arrow'), 'btn primary', 'library')}${secondary}</div></div>
  </section>
  <section class="topics"><div class="between sectiontitle"><h2>Học theo chủ đề</h2><div class="filters">${focusControl()}
  <div class="seg" role="group" aria-label="Cấp độ học">${levels.map((l) => button('level', l, 'level', l, 'aria-pressed="' + (l === u.studyLevel) + '"')).join('')}</div></div></div>
  <div class="grid">${groups
    .slice(0, expanded ? groups.length : 9)
    .map(({ k, words, seen, due }) =>
      button(
        'topic',
        `${spot(k)}<span class="info"><strong>${topicNames[k]}</strong><span class="meta">${seen} / ${words.length} từ${due ? ' · ' + due + ' cần ôn' : ''}</span>${bar(seen, words.length)}</span>${icon('right', 18)}`,
        'topic',
        k,
      ),
    )
    .join('')}</div>
  ${groups.length > 9 ? button('expand', (expanded ? 'Thu gọn' : 'Xem tất cả ' + groups.length + ' chủ đề') + icon('down', 17), 'more ' + (expanded ? 'up' : ''), '', 'aria-expanded="' + expanded + '"') : ''}
  </section>`;
}
function rememberBtn(w) {
  const yes = AppState.saved.includes(w.id);
  return ib('save', 'save', (yes ? 'Bỏ lưu ' : 'Lưu ') + w.word, w.id, yes ? 'marked' : '');
}
function speaker(text, label = 'Nghe phát âm') {
  return ib('say', 'speaker', label, text, 'sound');
}
function wordInfo(w) {
  const example = (en, vi) =>
    en
      ? `<div class="example"><div class="between"><span lang="en">${highlightTargetWord(en, w.word)}</span>${speaker(en, 'Nghe ví dụ')}</div><p>${esc(vi)}</p></div>`
      : '';
  const family = Object.entries(w.wordFamily || {})
    .map(([k, v]) => `<p>${esc(k)} · ${esc(v)}</p>`)
    .join('');
  const extra =
    (w.usageNote ? `<p>${esc(w.usageNote)}</p>` : '') +
    (w.paraphrase ? `<p lang="en">${esc(w.paraphrase)}</p>` : '') +
    (w.extra || []).map((e) => example(e.en, e.vi)).join('') +
    (family ? '<b>Họ từ</b>' + family : '');
  const variant = spellings.get(normalizeAnswer(w.word));
  const coll = (w.collocations || []).filter((c) => normalizeAnswer(c) !== normalizeAnswer(w.word));
  return `<div class="wordinfo">
    <div class="between"><span class="muted">${w.level} · ${topicNames[w.topic]}</span>${rememberBtn(w)}</div>
    <div class="wordline"><h2 lang="en">${esc(w.word)}</h2>${speaker(w.word)}</div>
    <p><span class="ipa">${esc(w.ipa)}</span> ${esc(w.pos)}</p>
    ${variant ? '<span class="small">Cách viết khác · ' + esc(variant) + '</span>' : ''}<h3>${esc(w.meaningVi)}</h3>
    ${w.definitionEn ? `<p lang="en">${esc(w.definitionEn)}</p>` : ''}
    ${example(w.example, w.exampleVi)}
    ${coll.length ? `<div class="coll">${coll.map((c) => `<span lang="en">${esc(c)}</span>`).join('')}</div>` : ''}
    ${extra ? `<details><summary>Cách dùng & ví dụ thêm</summary>${extra}</details>` : ''}
  </div>`;
}
function matches(w, q) {
  if (!q) return true;
  if (!searchIndex.has(w))
    searchIndex.set(
      w,
      normalizeSearch(
        [
          w.word,
          spellings.get(normalizeAnswer(w.word)),
          w.meaningVi,
          topicNames[w.topic],
          ...(w.collocations || []),
        ].join('\n'),
      ),
    );
  return searchIndex.get(w).includes(q);
}
function renderLibrary() {
  const names = { ...topicNames };
  if (!AppState.customWords.length) delete names.own;
  const select = (key, title, values) =>
    `<label class="select"><select data-filter="${key}" aria-label="${title}">${opts({ '': title, ...values }, library[key])}</select>${icon('down', 16)}</label>`;
  main.innerHTML = `<div class="between page-title"><h1>Thư viện</h1>${button('add', icon('plus') + 'Thêm từ', 'btn primary')}</div>
   <div class="searchbox">${icon('search', 22)}<input aria-label="Tìm từ" id="search" autocomplete="off" type="search" value="${esc(library.query)}" placeholder="Tìm từ, nghĩa tiếng Việt hoặc cụm từ…"></div>
   <div class="libfilters">${focusControl()}${select('level', 'Mọi cấp độ', { B1: 'B1', B2: 'B2', C1: 'C1' })}${select('topic', 'Mọi chủ đề', names)}${select('status', 'Mọi trạng thái', { new: 'Chưa học', due: 'Đến hạn ôn', known: 'Đã học', master: 'Đã nhớ lâu' })}
   ${button('bookmarks', icon('save', 17) + 'Đã lưu', 'btn filter', '', 'aria-pressed="' + !!library.saved + '"')}</div>
   <div id="results"></div>`;
  renderList();
}
let results = [];
function renderList() {
  const { level, topic, status, saved, limit } = library,
    q = normalizeSearch(library.query.trim());
  const poolSaved = new Set(AppState.saved);
  results = pool.filter(
    (w) =>
      (!level || w.level === level) &&
      (!topic || w.topic === topic) &&
      (!saved || poolSaved.has(w.id)) &&
      (!status || { new: !boxOf(w), known: !!boxOf(w), master: boxOf(w) === 5, due: due(w) }[status]) &&
      matches(w, q),
  );
  const rank = (w) =>
    w.word.toLowerCase() === q
      ? 0
      : w.word.toLowerCase().startsWith(q)
        ? 1
        : w.word.toLowerCase().includes(q)
          ? 2
          : normalizeSearch(w.meaningVi).startsWith(q)
            ? 3
            : 4;
  results.sort((a, b) => (q ? rank(a) - rank(b) : 0) || a.word.localeCompare(b.word, 'en'));
  const filtered = q || level || topic || status || saved;
  const batch = topic || saved || q || status;
  const practiceOnly = results.length && results.every((w) => boxOf(w) && !due(w));
  $('#results').innerHTML =
    `<div class="between resulthead"><div class="row"><b role="status">${fmt(results.length)} từ</b>${filtered ? button('clear', 'Xóa bộ lọc', 'link') : ''}</div>${batch && results.length ? button('batch', icon(practiceOnly ? 'review' : 'book', 18) + (practiceOnly ? 'Ôn tự do' : 'Học nhóm này'), 'btn primary') : ''}</div>
  <div class="panel wordlist">${
    results
      .slice(0, limit)
      .map(
        (w) => `<div class="wordrow">
   ${speaker(w.word, 'Nghe ' + w.word)}<button class="wordlink" data-act="word" data-value="${w.id}"><span><strong lang="en">${esc(w.word)}</strong><span class="small">${w.level} · ${topicNames[w.topic]}</span></span>
   <span class="meaning">${esc(w.meaningVi)}</span><span class="state ${due(w) ? 'hot' : ''}">${due(w) ? 'Đến hạn ôn' : boxOf(w) === 5 ? 'Nhớ lâu' : boxOf(w) ? 'Đang học' : 'Mới'}</span></button>${rememberBtn(w)}</div>`,
      )
      .join('') ||
    `<div class="empty"><h3>${saved ? 'Chưa có từ đã lưu phù hợp' : 'Không tìm thấy từ phù hợp'}</h3><p>Thử từ khóa ngắn hơn hoặc xóa bộ lọc.</p>${AppState.user.studyFocus === 'ielts' ? button('all', 'Tìm trong toàn bộ thư viện', 'btn') : ''}</div>`
  }</div>
    ${results.length > limit ? button('more', 'Xem thêm' + icon('down', 16), 'more') : ''}`;
}
function changeFocus(val) {
  AppState.user.studyFocus = val;
  persist();
  reindex();
  expanded = false;
  library.limit = 30;
  if (page === 'home') renderHome();
  else if (page === 'progress') renderProgress();
  else renderLibrary();
}
function showWord(w) {
  const prog = AppState.wordProgress[w.id];
  openDialog(
    'Chi tiết từ',
    wordInfo(w) +
      `<div class="between foot">${w.isCustom ? ib('edit', 'edit', 'Sửa từ', w.id) + ib('delete', 'trash', 'Xóa từ', w.id, 'danger') : ''}
  <span class="small">${prog?.box ? 'Lần ôn tiếp theo · ' + new Date(prog.nextReview).toLocaleDateString('vi-VN') : 'Chưa học'}</span>
  ${button('one', boxOf(w) ? 'Ôn từ này' : 'Học từ này', 'btn primary', w.id)}</div>`,
  );
}
function toggleSaved(w) {
  const saved = AppState.saved;
  if (saved.includes(w.id)) saved.splice(saved.indexOf(w.id), 1);
  else saved.push(w.id);
  persist();
  if (page === 'library' && library.saved && !saved.includes(w.id)) renderList();
  for (const node of document.querySelectorAll('[data-act="save"]')) {
    if (node.dataset.value !== w.id) continue;
    const label = (saved.includes(w.id) ? 'Bỏ lưu ' : 'Lưu ') + w.word;
    node.classList.toggle('marked', saved.includes(w.id));
    node.title = label;
    node.setAttribute('aria-label', label);
  }
}
const actions = {
  go: (dest) => go(dest, dest === 'library' && page !== 'library'),
  topic: (k) => {
    Object.assign(library, {
      topic: k,
      level: AppState.user.studyLevel,
      saved: false,
      query: '',
      status: '',
      limit: 30,
    });
    go('library');
  },
  level: (l) => {
    AppState.user.studyLevel = l;
    persist();
    renderHome();
    $('.level[aria-pressed=true]').focus({ preventScroll: true });
  },
  expand: () => {
    expanded = !expanded;
    renderHome();
    if (!expanded) $('.topics').scrollIntoView();
  },
  word: (id) => showWord(byId.get(id)),
  save: (id) => toggleSaved(byId.get(id)),
  say: (text) => AudioManager.speak(text),
  close: closeDialog,
  all: () => changeFocus('all'),
  bookmarks: () => {
    library.saved = !library.saved;
    library.limit = 30;
    renderLibrary();
  },
  clear: () => {
    library.saved = false;
    go('library', true);
  },
  more: () => {
    library.limit += 40;
    renderList();
  },
  batch: () => studyGroup(results),
  one: (id) => studyGroup([byId.get(id)]),
  learn: () => learn(),
  review: () => review(),
  practice: () => practice(),
  resume: () => resume(),
  test: () => placement(),
  add: () => customForm(),
  edit: (id) => customForm(byId.get(id)),
  delete: (id) => removeCustom(id),
};
function start() {
  readLocal();
  reindex();
  applySettings();
  AudioManager.init();
  readSession();
  rememberPage('home', true);
  go('home');
  window.addEventListener('popstate', (event) => {
    const next = event.state?.lexiup;
    if (session) {
      paused = session;
      session = null;
    }
    if (next === 'study' && paused) {
      resume();
      return;
    }
    const dest = Object.hasOwn(routes, next) ? next : 'home';
    rememberPage(dest, true);
    go(dest, false, true);
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button[data-act]');
    if (!el || el.disabled) return;
    const { act, value } = el.dataset;
    if (Object.hasOwn(actions, act)) actions[act](value, el);
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeDialog();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        closeDialog();
    }
  });
  main.addEventListener('input', (e) => {
    if (e.target.id === 'search') {
      library.query = e.target.value;
      library.limit = 30;
      renderList();
    }
  });
  main.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'focus') changeFocus(el.value);
    if (el.dataset.filter) {
      library[el.dataset.filter] = el.value;
      library.limit = 30;
      renderList();
    }
    if (el.dataset.setting) setting(el.dataset.setting, el.type === 'checkbox' ? el.checked : el.value);
  });
  document.addEventListener('keydown', keyboard);
  window.addEventListener('storage', syncOtherTab);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshClock();
  });
  setInterval(refreshClock, 60000);
}
function refreshClock() {
  if (session || dialog.open || document.hidden) return;
  checkDailyResetAndStreak();
  if (page === 'home' && !main.contains(document.activeElement)) {
    renderHeader();
    renderHome();
  }
  if (page === 'progress' && !main.contains(document.activeElement)) {
    renderHeader();
    renderProgress();
  }
  if (page === 'library' && !main.contains(document.activeElement)) renderList();
}
let syncTimer;
function syncOtherTab(e) {
  if (!Object.values(keys).includes(e.key) || storageError) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    readLocal();
    reindex();
    applySettings();
    readSession();
    if (session) {
      session = null;
      paused = null;
      storeSession();
      go('home');
      toast('Dữ liệu đã thay đổi ở tab khác. Hãy tiếp tục trên một tab.');
    } else if (!dialog.open && page in routes) go(page);
  }, 80);
}
