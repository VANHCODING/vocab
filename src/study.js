// Only persist identifiers. A page reload must never rescore the last answer.
function storeSession() {
  try {
    if (session) sessionStorage.setItem(pendingKey, JSON.stringify(session));
    else sessionStorage.removeItem(pendingKey);
    return true;
  } catch {
    return false;
  }
}
function readSession() {
  paused = null;
  try {
    const data = JSON.parse(sessionStorage.getItem(pendingKey));
    if (
      data?.queue?.length &&
      data.queue.every((id) => typeof id === 'string') &&
      ['all', 'ielts'].includes(data.focus) &&
      levels.includes(data.level) &&
      ['start', 'intro', 'quiz', 'answered'].includes(data.phase) &&
      Number.isInteger(data.total) &&
      data.total > 0 &&
      data.total <= 20 &&
      Array.isArray(data.errors) &&
      [...data.queue, ...data.errors].every(
        (id) =>
          (data.focus === 'ielts' ? reading : builtIn).some((w) => w.id === id) ||
          AppState.customWords.some((w) => w.id === id),
      ) &&
      ['learn', 'review', 'practice', 'group'].includes(data.mode)
    )
      paused = data;
  } catch {}
}
function learn() {
  checkDailyResetAndStreak();
  // Continue a partially learned topic before starting another one.
  const groups = groupTopics().filter((g) => g.seen < g.words.length);
  groups.sort((a, b) => Number(!!b.seen) - Number(!!a.seen));
  const words = [];
  for (const group of groups) {
    const fresh = shuffledCopy(group.words.filter((w) => !boxOf(w)));
    fresh.sort((a, b) => (a.priority || 1) - (b.priority || 1));
    words.push(...fresh);
    if (words.length >= batchSize()) break;
  }
  begin(words.slice(0, batchSize()), 'learn');
}
function practice() {
  const known = pool.filter(boxOf);
  const sameLevel = known.filter((w) => w.level === AppState.user.studyLevel);
  begin(shuffledCopy(sameLevel.length ? sameLevel : known).slice(0, 10), 'practice');
}
function review() {
  begin(dueList().slice(0, 20), 'review');
}
function studyGroup(words) {
  checkDailyResetAndStreak();
  const ready = [...dueList(words), ...shuffledCopy(words.filter((w) => !boxOf(w)))];
  if (!ready.length) return begin(shuffledCopy(words).slice(0, 10), 'practice');
  begin(ready.slice(0, batchSize()), 'group');
}
function begin(words, mode) {
  if (!words.length) return toast('Hãy chọn một chủ đề hoặc cấp độ khác.');
  if (paused) {
    openDialog(
      'Bắt đầu buổi mới?',
      `<p>Các câu đã trả lời vẫn được tính. Buổi đang tạm dừng sẽ kết thúc.</p><div class="foot">${button('resume', 'Tiếp tục buổi cũ')}<button class="btn primary" id="replace">Bắt đầu buổi mới</button></div>`,
    );
    $('#replace').onclick = () => {
      paused = null;
      begin(words, mode);
    };
    return;
  }
  session = {
    mode,
    focus: AppState.user.studyFocus,
    level: AppState.user.studyLevel,
    queue: words.map((w) => w.id),
    total: words.length,
    completed: 0,
    errors: [],
    xp: 0,
    phase: 'start',
    origin: page === 'library' ? 'library' : 'home',
  };
  enterStudy();
}
function resume() {
  session = paused;
  paused = null;
  if (!session) return;
  if (session.focus !== AppState.user.studyFocus || session.level !== AppState.user.studyLevel) {
    Object.assign(AppState.user, { studyFocus: session.focus, studyLevel: session.level });
    persist();
    reindex();
  }
  enterStudy();
}
function enterStudy() {
  closeDialog();
  AudioManager.stop();
  rememberPage('study');
  page = 'study';
  document.body.dataset.page = page;
  document.title = 'Buổi học · LexiUp';
  main.innerHTML = `<div class="studywrap"><div class="between sessionhead">${ib('exit', 'close', 'Thoát buổi học')}<div id="meter"></div><span id="counter"></span></div><div id="stage" class="panel" tabindex="-1"></div></div>`;
  showCard();
}
const modes = {
  learn: 'Học từ mới',
  review: 'Ôn tập',
  practice: 'Ôn tự do · Giữ nguyên lịch ôn',
  group: 'Học theo nhóm',
};
function showCard() {
  const s = session,
    w = byId.get(s.queue[0]);
  if (!w) return finish();
  const retry = s.errors.includes(w.id);
  if (s.phase === 'start') s.phase = !boxOf(w) && !retry ? 'intro' : 'quiz';
  const stage = $('#stage');
  $('#meter').innerHTML = bar(s.completed, s.total);
  $('#counter').textContent = Math.min(s.total, s.completed + 1) + ' / ' + s.total;
  const label = retry ? 'Thử lại' : modes[s.mode];
  stage.innerHTML = `<div class="sessionlabel">${label}</div><div id="question"></div><div id="feedback"></div>`;
  const root = $('#question');
  window.scrollTo(0, 0);
  stage.focus({ preventScroll: true });
  if (s.phase === 'intro') {
    root.innerHTML =
      wordInfo(w) +
      `<div class="foot"><span class="small shortcut">Nhấn Enter để tiếp tục</span>${button('quiz', 'Luyện tập' + icon('arrow'), 'btn primary')}</div>`;
    AudioManager.speak(w.word, null, null, true);
  } else if (s.phase === 'answered') {
    root.innerHTML = wordInfo(w);
    feedback();
  } else quiz(w, retry);
  storeSession();
}
let answer = '',
  matched;
function quiz(w, retry, force) {
  const root = $('#question'),
    s = session;
  const span = w.example && findTargetSpan(w.example, w.word);
  const known = pool.filter(boxOf).length;
  const types = ['meaning', 'type'];
  if (span) types.push('blank');
  if (w.definitionEn) types.push('english');
  if (known >= 4 && boxOf(w)) types.push('match');
  if (AppState.user.speechEnabled && AudioManager.isAvailable()) types.push('listen');
  const type = force || (retry || (!s.completed && !boxOf(w)) ? 'meaning' : shuffledCopy(types)[0]);
  s.type = type;
  const title = (t) => `<h2 class="prompt">${t}</h2>`;
  const word = `<div class="wordline"><h2 lang="en">${esc(w.word)}</h2>${speaker(w.word)}</div><p class="muted">${esc(w.ipa)} · ${esc(w.pos)}</p>`;
  if (type === 'type' || type === 'listen') {
    answer = w.word;
    root.innerHTML =
      (type === 'listen'
        ? title('Nghe và viết lại từ') +
          `<div class="row">${button('say', icon('speaker') + 'Nghe lại', 'btn', w.word)}${button('alternative', 'Đổi câu hỏi', 'link')}</div>`
        : title('Viết từ tiếng Anh') +
          `<h3>${esc(w.meaningVi)}</h3><p class="hint">${esc(w.pos)} · ${w.word
            .split(' ')
            .map((part) => esc(part[0]) + ' _'.repeat(Math.max(0, part.length - 1)))
            .join('　')}</p>`) +
      `<form id="typing"><input aria-label="Câu trả lời" id="reply" autocomplete="off" lang="en" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Nhập từ tiếng Anh…" required maxlength="100"><div class="between">${button('skip', 'Chưa nhớ', 'link')}<button type="submit" class="btn primary">Kiểm tra</button></div></form>`;
    $('#typing').onsubmit = (e) => {
      e.preventDefault();
      if ($('#reply').value.trim()) grade(acceptSpelling($('#reply').value, answer));
    };
    if (type === 'listen') AudioManager.speak(w.word);
    $('#reply').focus({ preventScroll: true });
    return;
  }
  if (type === 'match') {
    const list = [w, ...getDistractors(w, 'meaningVi', 3, true)];
    if (list.length < 4) return quiz(w, retry, 'meaning');
    matched = { left: null, right: null, n: 0 };
    const column = (field, side) =>
      `<div>${shuffledCopy(list)
        .map((x) => button('pair', esc(x[field]), 'option', x.id, 'data-side="' + side + '"'))
        .join('')}</div>`;
    root.innerHTML =
      title('Ghép từ với nghĩa tương ứng') +
      `<div class="pairs">${column('word', 'left')}${column('meaningVi', 'right')}</div>`;
    return;
  }
  const blank = type === 'blank' && span;
  let question;
  if (blank) {
    answer = span.text;
    question =
      title('Chọn từ điền vào chỗ trống') +
      `<div class="example" lang="en">${esc(w.example.slice(0, span.start))} ______ ${esc(w.example.slice(span.start + span.text.length))}<p lang="vi">${esc(w.exampleVi)}</p></div>`;
  } else if (type === 'english') {
    answer = w.word;
    question =
      title('Từ nào phù hợp với định nghĩa?') + `<div class="example" lang="en">${esc(w.definitionEn)}</div>`;
  } else {
    answer = w.meaningVi;
    question = title('Chọn nghĩa phù hợp') + word;
  }
  const field = type === 'meaning' ? 'meaningVi' : 'word';
  const other = getDistractors(w, field, 4)
    .map((i) => i[field])
    .filter((v) => normalizeAnswer(v) !== normalizeAnswer(answer))
    .slice(0, 3);
  root.innerHTML = question + choices(shuffledCopy([answer, ...other]), 'answer');
}
function choices(values, action) {
  return `<div class="choices">${values.map((v, i) => button(action, `<span>${i + 1}</span>${esc(v)}`, 'option', v)).join('')}</div>`;
}
function matchPair(id, el) {
  if (session.phase !== 'quiz') return;
  const side = el.dataset.side;
  matched[side]?.classList.remove('selected');
  matched[side] = el;
  el.classList.add('selected');
  const { left, right } = matched;
  if (!left || !right) return;
  if (left.dataset.value !== right.dataset.value) {
    if (![left, right].some((b) => b.dataset.value === session.queue[0])) {
      left.classList.remove('selected');
      right.classList.remove('selected');
      matched.left = matched.right = null;
      toast('Hai mục này chưa khớp. Hãy thử lại.');
      return;
    }
    left.classList.add('bad');
    right.classList.add('bad');
    return grade(false);
  }
  left.disabled = right.disabled = true;
  matched.left = matched.right = null;
  if (++matched.n === 4) grade(true);
}
function grade(ok, el) {
  const s = session;
  if (!s || s.phase !== 'quiz') return;
  const w = byId.get(s.queue[0]),
    first = !s.errors.includes(w.id);
  s.phase = 'answered';
  s.correct = ok;
  if (ok) {
    s.xp += 10;
    s.completed++;
  } else if (first) s.errors.push(w.id);
  recordAnswer(w, ok, first, s.mode === 'practice');
  storeSession();
  for (const b of document.querySelectorAll('#question button,#reply')) {
    if (b.dataset.act !== 'say') b.disabled = true;
    if (b.dataset.act === 'answer' && b.dataset.value === answer) b.classList.add('selected');
  }
  if (!ok) el?.classList.add('bad');
  if (ok) AudioManager.playCorrectSound();
  else AudioManager.playErrorSound();
  feedback();
  AudioManager.speak(w.word, null, null, true);
}
function feedback() {
  const s = session,
    w = byId.get(s.queue[0]);
  const correct = s.correct;
  $('#meter').innerHTML = bar(s.completed, s.total);
  $('#feedback').innerHTML =
    `<div class="feedback ${correct ? 'good' : 'bad'}" role="status"><b>${correct ? 'Chính xác! +10 XP' : 'Chưa đúng. Bạn sẽ gặp lại từ này.'}</b>
  <p>${esc(w.word)} · ${esc(w.meaningVi)}</p>
  ${!correct && w.example ? `<p>${highlightTargetWord(w.example, w.word)}</p>` : ''}
  </div><div class="between">${rememberBtn(w)}${button('next', (s.completed === s.total ? 'Xem kết quả' : 'Tiếp tục') + icon('arrow'), 'btn primary')}</div>`;
  $('[data-act=next]').focus();
}
function next() {
  if (session?.phase !== 'answered') return;
  AudioManager.stop();
  const s = session,
    id = s.queue.shift();
  if (!s.correct) s.queue.push(id);
  s.phase = 'start';
  if (!s.queue.length) finish();
  else showCard();
}
function finish() {
  const s = session;
  session = null;
  storeSession();
  AudioManager.stop();
  page = 'summary';
  rememberPage(s.origin, true);
  document.title = 'Kết quả · LexiUp';
  document.body.dataset.page = page;
  renderHeader();
  main.innerHTML = `<div class="studywrap panel summary"><div class="success">${icon('check', 36)}</div>
    <h1>Hoàn thành buổi học!</h1><div class="numbers">
    <div><b>${s.total}</b>từ đã luyện</div><div><b>${Math.round((100 * (s.total - s.errors.length)) / s.total)}%</b>đúng lần đầu</div><div><b>+${s.xp}</b>XP</div></div>
    ${
      s.errors.length
        ? `<h3>Từ cần chú ý</h3>${s.errors
            .map((id) => {
              const w = byId.get(id);
              return `<div class="wordrow">${speaker(w.word)}<div><strong>${esc(w.word)}</strong><p>${esc(w.meaningVi)}</p></div></div>`;
            })
            .join('')}`
        : ''
    }
    <div class="foot">${button('go', s.origin === 'library' ? 'Về thư viện' : 'Trang chủ', 'btn', s.origin)}
    ${dueList().length ? button('review', 'Ôn tập', 'btn primary') : levelWords().some((w) => !boxOf(w)) ? button('learn', 'Học tiếp' + icon('arrow'), 'btn primary') : ''}</div></div>`;
  main.focus();
  window.scrollTo(0, 0);
}
let exitDest;
function askExit(dest) {
  exitDest = dest;
  openDialog(
    'Tạm dừng buổi học?',
    `<p>Các câu đã trả lời được tính ngay. Bạn có thể tiếp tục trong tab này.</p><div class="foot">${button('close', 'Ở lại')}${button('end', 'Kết thúc', 'link danger')}${button('pause', 'Tạm dừng', 'btn primary')}</div>`,
  );
}
function leave(pause) {
  if (pause) paused = session;
  session = null;
  if (!pause) storeSession();
  go(exitDest);
}
function keyboard(e) {
  if (
    e.defaultPrevented ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.isComposing ||
    e.repeat ||
    dialog.open ||
    !session
  )
    return;
  if (e.key === 'Escape') {
    e.preventDefault();
    askExit(session.origin);
    return;
  }
  if (e.target.matches('input,textarea,select')) return;
  let target;
  if (/^[1-4]$/.test(e.key))
    target = document.querySelectorAll('#question .choices button')[Number(e.key) - 1];
  if (['Enter', ' '].includes(e.key) && !e.target.closest('button,summary'))
    target = $('[data-act=next]') || $('[data-act=quiz]');
  if (target) {
    e.preventDefault();
    target.click();
  }
}
Object.assign(actions, {
  quiz: () => {
    AudioManager.stop();
    session.phase = 'quiz';
    showCard();
  },
  answer: (value, el) => grade(value === answer, el),
  pair: matchPair,
  skip: () => grade(false),
  alternative: () => {
    AudioManager.stop();
    quiz(byId.get(session.queue[0]), false, 'meaning');
  },
  next,
  exit: () => askExit(session.origin),
  end: () => leave(false),
  pause: () => leave(true),
});
