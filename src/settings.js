const settingRow = (title, control, subtitle = '') =>
  `<div class="between setting"><div><b>${title}</b>${subtitle ? `<p class="small">${subtitle}</p>` : ''}</div>${control}</div>`;
function renderSettings() {
  const u = AppState.user;
  const select = (key, title, values) =>
    settingRow(
      title,
      `<label class="select"><select aria-label="${title}" data-setting="${key}">${opts(values, String(u[key]))}</select>${icon('down', 16)}</label>`,
    );
  const toggle = (key, title, hint = '') =>
    settingRow(
      title,
      `<input type="checkbox" role="switch" aria-label="${title}" data-setting="${key}" ${u[key] ? 'checked' : ''}>`,
      hint,
    );
  const last = StorageManager.get('lexiup_last_backup_date', null);
  main.innerHTML = `<div class="narrow"><h1>Cài đặt</h1>
  <h2>Học tập</h2><div class="panel settings">
   ${select('dailyGoal', 'Mục tiêu mỗi ngày', { 5: '5 từ mới', 10: '10 từ mới', 15: '15 từ mới', 20: '20 từ mới' })}
   ${settingRow('Trình độ', button('test', u.placementLevel ? 'Làm lại' : 'Kiểm tra', 'link'), u.placementLevel ? 'Lần gần nhất · ' + u.placementScore + '/10 · Gợi ý ' + u.placementLevel : '10 câu hỏi để chọn cấp độ phù hợp')}
   ${select('studyLevel', 'Cấp độ học', { B1: 'B1', B2: 'B2', C1: 'C1' })}
  </div>
  <h2>Giao diện</h2><div class="panel settings">
   ${select('theme', 'Giao diện', { light: 'Sáng', dark: 'Tối' })}
   ${select('fontSize', 'Cỡ chữ', { sm: 'Nhỏ', md: 'Vừa', lg: 'Lớn' })}
   ${toggle('reducedMotion', 'Giảm chuyển động')}
  </div>
  <h2>Âm thanh</h2><div class="panel settings">
   ${toggle('speechEnabled', 'Tự đọc từ mới', 'Bao gồm bài luyện nghe')}
   ${toggle('soundEffectsEnabled', 'Âm báo đúng và sai')}
   ${select('voiceAccent', 'Giọng đọc', { us: 'Anh – Mỹ', uk: 'Anh – Anh' })}
   ${select('speechRate', 'Tốc độ đọc', { 0.8: 'Chậm · 0,8×', 1: 'Thường · 1×' })}
   ${toggle('onlineSpeech', 'Giọng đọc dự phòng', 'Khi thiết bị thiếu giọng đọc, gửi nội dung cần phát đến dịch vụ đọc trực tuyến.')}
   ${settingRow('Phát âm', button('say', icon('speaker', 18) + 'Nghe thử', 'link', 'Small steps every day make a real difference.'))}
  </div>
  <h2>Dữ liệu của bạn</h2><div class="panel settings">
    <p class="muted">Tiến độ và từ riêng chỉ lưu trong trình duyệt này. Hãy xuất bản sao trước khi đổi máy hoặc xóa dữ liệu trình duyệt.</p>
    <div class="row backup">${button('backup', icon('download', 18) + 'Xuất sao lưu', 'btn primary')}${button('import', icon('upload', 18) + 'Khôi phục')}</div>
    ${last ? `<span class="small">Lần xuất gần nhất · ${new Date(last).toLocaleString('vi-VN')}</span>` : ''}
    <details><summary>Đặt lại dữ liệu</summary><div class="row">${button('reset', 'Đặt lại tiến độ', 'link danger', 'progress')}${button('reset', 'Xóa mọi dữ liệu', 'link danger', 'all')}</div></details>
  </div>
  <details><summary>Về kho từ và cấp độ</summary><p>${fmt(builtIn.length)} mục theo ${Object.keys(TOPICS).length} chủ đề. Kho IELTS Reading chọn ${fmt(reading.length)} mục trong số đó. Một số mục có nghĩa riêng theo ngữ cảnh đọc. Hai kho dùng chung tiến độ của mỗi từ.</p>
   <p>Cấp B1, B2 và C1 là gợi ý học, có cả các mức do người biên tập ước lượng. Ví dụ được biên soạn phục vụ học tập. Việc tuyển chọn không xác nhận từ xuất hiện trong một đề thi cụ thể. Phiên âm tham khảo có thể khác với giọng thiết bị.</p></details>
  </div>`;
}
function setting(key, value) {
  if (key === 'dailyGoal' || key === 'speechRate') value = Number(value);
  AppState.user[key] = value;
  persist();
  applySettings();
  AudioManager.stop();
}
function renderProgress() {
  const u = AppState.user,
    known = pool.filter(boxOf),
    toReview = dueList();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return {
      label: i === 6 ? 'Hôm nay' : d.getDay() ? 'T' + (d.getDay() + 1) : 'CN',
      xp: AppState.history.find((h) => h.date === localDateKey(d))?.xp || 0,
    };
  });
  const max = Math.max(1, ...days.map((d) => d.xp));
  main.innerHTML = `<div class="narrow"><div class="between page-title"><h1>Tiến độ</h1>${focusControl()}</div>
    <div class="panel settings"><div class="numbers"><div><b>${fmt(known.length)}</b>Đã học</div><div><b>${known.filter((w) => boxOf(w) === 5).length}</b>Nhớ lâu</div><div><b>${toReview.length}</b>Đến hạn ôn</div></div>
    ${bar(known.length, pool.length)}<div class="between progressnote"><span class="muted">${fmt(known.length)} / ${fmt(pool.length)} từ trong kho</span>
    ${toReview.length ? button('review', 'Ôn ngay', 'btn primary') : known.length ? button('practice', 'Ôn tự do') : button('go', 'Chọn bài học', 'btn primary', 'home')}</div></div>
    <h2>Hoạt động 7 ngày qua</h2><div class="panel settings">
     <div class="between"><b>${fmt(days.reduce((t, d) => t + d.xp, 0))} XP</b><span class="small">Chuỗi học · ${fmt(u.streak)} ngày</span></div>
     <div class="chart">${days.map((d) => `<div><span>${d.xp}</span><i style="height:${Math.max(3, (100 * d.xp) / max)}px"></i>${d.label}</div>`).join('')}</div>
    </div>
    <h2>Lịch ôn theo mức ghi nhớ</h2><div class="panel settings">
      ${intervals
        .slice(1)
        .map((day, i) => {
          const n = known.filter((w) => boxOf(w) === i + 1).length;
          return `<div class="memory"><span>Mức ${i + 1} · ${day} ngày</span>${bar(n, Math.max(1, known.length))}<b>${n} từ</b></div>`;
        })
        .join('')}
      <p class="small">Trả lời đúng ngay lần đầu để tăng khoảng cách giữa hai lần ôn. Ôn tự do giữ nguyên lịch.</p>
    </div></div>`;
}
function customForm(editing = null) {
  const field = (name, label, max, required = false) =>
    `<label>${label}<input name="${name}" maxlength="${max}" ${required ? 'required' : ''}></label>`;
  openDialog(
    editing ? 'Sửa từ riêng' : 'Thêm từ riêng',
    `<form id="custom" class="form">
     ${field('word', 'Từ hoặc cụm từ tiếng Anh', 100, true)}${field('meaningVi', 'Nghĩa tiếng Việt', 500, true)}
     <div class="formrow"><label>Cấp độ<select name="level">${opts({ B1: 'B1', B2: 'B2', C1: 'C1' }, AppState.user.studyLevel)}</select></label>
     <label>Từ loại<select name="pos">${opts({ noun: 'Danh từ', verb: 'Động từ', adjective: 'Tính từ', adverb: 'Trạng từ', phrase: 'Cụm từ', 'phrasal verb': 'Cụm động từ', preposition: 'Giới từ', conjunction: 'Liên từ', pronoun: 'Đại từ', determiner: 'Từ hạn định' }, 'noun')}</select></label></div>
     <details><summary>Phiên âm, ví dụ và cụm từ</summary>${field('ipa', 'Phiên âm', 198)}${field('definitionEn', 'Định nghĩa tiếng Anh', 2000)}${field('example', 'Ví dụ', 2000)}${field('exampleVi', 'Dịch ví dụ', 2000)}${field('collocations', 'Cụm từ, cách nhau bằng dấu phẩy', 1000)}</details>
     <p role="alert" class="danger"></p><div class="foot">${button('close', 'Hủy')}<button class="btn primary">Lưu từ</button></div></form>`,
  );
  if (editing) {
    for (const el of $('#custom').elements) {
      if (!el.name) continue;
      el.value = el.name === 'collocations' ? editing.collocations.join(', ') : editing[el.name] || '';
    }
  }
  $('#custom input').focus();
  $('#custom').onsubmit = (e) => {
    e.preventDefault();
    const input = Object.fromEntries(new FormData(e.target));
    if (editing) input.id = editing.id;
    input.collocations = input.collocations
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (input.ipa.trim()) input.ipa = '/' + input.ipa.trim().replace(/^\/+|\/+$/g, '') + '/';
    const w = normalizeCustomWord(input);
    const error = $('#custom [role=alert]');
    if (!w) {
      error.textContent = 'Kiểm tra từ tiếng Anh, nghĩa và cấp độ.';
      return;
    }
    const existing = [...builtIn, ...AppState.customWords].find(
      (x) => x.id !== editing?.id && acceptSpelling(x.word, w.word),
    );
    if (existing) {
      error.textContent = byId.has(existing.id)
        ? 'Từ này đã có trong thư viện.'
        : 'Từ này có trong kho Tất cả từ.';
      return;
    }
    if (editing)
      AppState.customWords = AppState.customWords.map((item) => (item.id === editing.id ? w : item));
    else AppState.customWords.push(w);
    persist();
    reindex();
    Object.assign(library, { query: '', level: '', topic: 'own', status: '', limit: 30, saved: false });
    go('library');
    toast((editing ? 'Đã sửa ' : 'Đã thêm ') + w.word);
  };
}
function removeCustom(id) {
  const w = byId.get(id);
  if (!w?.isCustom) return;
  openDialog(
    'Xóa từ riêng?',
    `<p>Bạn sẽ xóa “${esc(w.word)}” và lịch ôn của từ này.</p><div class="foot">${button('close', 'Hủy')}<button class="btn danger" id="confirmDelete">Xóa từ</button></div>`,
  );
  $('#confirmDelete').onclick = () => {
    AppState.customWords = AppState.customWords.filter((x) => x.id !== id);
    AppState.saved = AppState.saved.filter((x) => x !== id);
    delete AppState.wordProgress[id];
    if (paused && (paused.queue.includes(id) || paused.errors.includes(id))) {
      paused = null;
      storeSession();
    }
    persist();
    reindex();
    go('library', true);
  };
}
function requestRestore() {
  openDialog(
    'Khôi phục bản sao lưu',
    `<div class="form"><label>Chọn tệp JSON<input id="file" type="file" accept=".json,application/json"></label><label>Hoặc dán nội dung sao lưu<textarea rows="5" id="pasted"></textarea></label><p role="alert" class="danger"></p>
   <div class="foot">${button('close', 'Hủy')}<button class="btn primary" id="preview">Kiểm tra bản sao</button></div></div>`,
  );
  $('#preview').onclick = async () => {
    const file = $('#file').files[0],
      error = $('dialog [role=alert]');
    try {
      if (file?.size > 15000000) throw Error('Tệp lớn hơn 15 MB.');
      const raw = JSON.parse(file ? await file.text() : $('#pasted').value);
      if (!dialog.open || !error.isConnected) return;
      if (raw?.app !== 'LexiUp') throw Error('Hãy dùng tệp sao lưu tiến độ LexiUp.');
      const data = unpack(raw, true);
      openDialog(
        'Thay dữ liệu hiện tại?',
        `<p>Bản sao có ${data.user.xp} XP, ${Object.keys(data.wordProgress).length} mục tiến độ, ${data.customWords.length} từ tự thêm và ${data.saved.length} từ đã lưu. Dữ liệu hiện tại sẽ bị thay thế.</p>
      <div class="foot">${button('close', 'Hủy')}<button class="btn primary" id="restore">Khôi phục</button></div>`,
      );
      $('#restore').onclick = () => replaceState(data);
    } catch (err) {
      error.textContent =
        err instanceof SyntaxError ? 'Không đọc được JSON. Kiểm tra lại bản sao.' : err.message;
    }
  };
}
function replaceState(data, reset = false) {
  if (!persist(data)) {
    toast('Chưa lưu được. Dữ liệu hiện tại vẫn được giữ.');
    return;
  }
  AppState = data;
  paused = null;
  storeSession();
  applySettings();
  reindex();
  if (reset)
    try {
      localStorage.removeItem('lexiup_last_backup_date');
      localStorage.removeItem('lexiup_vocab_data');
    } catch {}
  go('home', true);
  toast(reset ? 'Đã đặt lại dữ liệu.' : 'Đã khôi phục bản sao lưu.');
}
function reset(mode) {
  const all = mode === 'all';
  openDialog(
    all ? 'Xóa mọi dữ liệu?' : 'Đặt lại tiến độ?',
    `<p>${all ? 'Xóa tiến độ, điểm, cài đặt, từ đã lưu và từ riêng. Nhập XOA để xác nhận.' : 'Xóa lịch ôn, điểm, chuỗi ngày và lịch sử học. Giữ lại từ riêng, từ đã lưu và cài đặt.'}</p>
   ${all ? '<div class="form"><input aria-label="Nhập XOA" id="confirmText" autocomplete="off"></div>' : ''}<div class="foot">${button('close', 'Hủy')}<button class="btn danger" id="confirmReset" ${all ? 'disabled' : ''}>Xác nhận</button></div>`,
  );
  if (all)
    $('#confirmText').oninput = (e) => {
      $('#confirmReset').disabled = e.target.value.trim().toUpperCase() !== 'XOA';
    };
  $('#confirmReset').onclick = () => {
    const user = all
      ? { ...defaults }
      : { ...AppState.user, streak: 0, xp: 0, lastStudyDate: null, todayLearnedCount: 0 };
    replaceState(
      {
        user,
        wordProgress: {},
        history: [],
        customWords: all ? [] : AppState.customWords,
        saved: all ? [] : AppState.saved,
      },
      true,
    );
  };
}
Object.assign(actions, {
  backup,
  import: requestRestore,
  reset,
  testAnswer: (v) => {
    testAnswers.push(v);
    showTestQuestion();
  },
  useLevel: (v) => {
    AppState.user.studyLevel = v;
    persist();
    go('home');
  },
});
