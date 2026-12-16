function normalizeUser(input) {
  const result = { ...defaults };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result;
  const options = {
    theme: ['light', 'dark'],
    fontSize: ['sm', 'md', 'lg'],
    voiceAccent: ['us', 'uk'],
    studyFocus: ['ielts', 'all'],
    studyLevel: ['B1', 'B2', 'C1'],
    placementLevel: ['B1', 'B2', 'C1', null],
    dailyGoal: [5, 10, 15, 20],
    speechRate: [0.8, 1],
  };
  for (const [key, values] of Object.entries(options))
    if (values.includes(input[key])) result[key] = input[key];
  for (const key of ['soundEffectsEnabled', 'speechEnabled', 'onlineSpeech', 'reducedMotion', 'reviewedOnly'])
    if (typeof input[key] === 'boolean') result[key] = input[key];
  for (const key of ['xp', 'streak', 'todayLearnedCount'])
    if (Number.isSafeInteger(input[key]) && input[key] >= 0) result[key] = input[key];
  if (Number.isInteger(input.placementScore) && input.placementScore >= 0 && input.placementScore <= 10)
    result.placementScore = input.placementScore;
  if (typeof input.lastStudyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.lastStudyDate))
    result.lastStudyDate = input.lastStudyDate;
  if (!input.studyLevel && result.placementLevel) result.studyLevel = result.placementLevel;
  return result;
}

function normalizeProgress(input) {
  const result = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result;
  for (const [id, progress] of Object.entries(input)) {
    if (
      !/^(?:ox-\d{4,}|(?:edu|supp|ielts)-[a-z0-9-]+|custom-[A-Za-z0-9-]+|[bc][12]-\d+)$/.test(id) ||
      !progress ||
      typeof progress !== 'object'
    )
      continue;
    if (!Number.isInteger(progress.box) || progress.box < 0 || progress.box > 5) continue;
    if (![progress.nextReview, progress.lastReview].every((value) => Number.isFinite(value) && value >= 0))
      continue;
    result[id] = {
      box: progress.box,
      nextReview: progress.nextReview,
      lastReview: progress.lastReview,
      correctStreak:
        Number.isSafeInteger(progress.correctStreak) && progress.correctStreak >= 0
          ? progress.correctStreak
          : 0,
    };
  }
  return result;
}

function normalizeHistory(input) {
  return Array.isArray(input)
    ? input
        .filter(
          (item) =>
            item &&
            /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
            Number.isSafeInteger(item.xp) &&
            item.xp >= 0 &&
            Number.isSafeInteger(item.wordsCount) &&
            item.wordsCount >= 0,
        )
        .slice(-365)
        .map((item) => ({ date: item.date, xp: item.xp, wordsCount: item.wordsCount }))
    : [];
}

const StorageManager = {
  get(key, defaultValue) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.warn(`[StorageManager] Failed to get ${key}:`, e);
      return defaultValue;
    }
  },

  setBatch(values) {
    const previous = new Map();
    const written = [];
    try {
      const serialized = Object.entries(values).map(([key, value]) => [key, JSON.stringify(value)]);
      for (const [key] of serialized) previous.set(key, localStorage.getItem(key));
      for (const [key, value] of serialized) {
        if (previous.get(key) === value) continue;
        localStorage.setItem(key, value);
        written.push(key);
      }
      return true;
    } catch (error) {
      for (const key of written.reverse()) {
        try {
          const value = previous.get(key);
          if (value === null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        } catch (rollbackError) {
          console.warn('[StorageManager] Rollback failed:', rollbackError);
        }
      }
      console.warn('[StorageManager] Batch save failed:', error);
      return false;
    }
  },
};
let AppState = {
  customWords: [],
  saved: [],
  user: {
    xp: 0,
    streak: 0,
    lastStudyDate: null,
    dailyGoal: 10,
    todayLearnedCount: 0,
    theme: 'light',
    fontSize: 'md',
    soundEffectsEnabled: true,
    speechEnabled: true,
    onlineSpeech: true,
    voiceAccent: 'us', // 'us' | 'uk'
    speechRate: 1.0, // 0.8 | 1.0
    reducedMotion: false,
    placementLevel: null, // 'B1' | 'B2' | 'C1'
    placementScore: null,
    studyLevel: 'B1',
    studyFocus: 'ielts',
    reviewedOnly: true,
  },
  wordProgress: {}, // wordId -> { box: 0..5, nextReview: timestamp, lastReview: timestamp, correctStreak: 0 }
  history: [], // [{ date: 'YYYY-MM-DD', xp: 50, wordsCount: 10 }]
};

function checkDailyResetAndStreak(user = AppState.user) {
  const today = localDateKey();
  const last = user.lastStudyDate;

  if (!last) {
    user.todayLearnedCount = 0;
  } else if (last !== today) {
    const lastDate = new Date(last);
    const currDate = new Date(today);
    const diffDays = Math.round((currDate - lastDate) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      // Consecutive day, keep streak
    } else if (diffDays > 1) {
      user.streak = 0;
    }
    user.todayLearnedCount = 0;
  }
}

const defaults = { ...AppState.user };
const keys = {
  user: 'lexiup_user_state',
  wordProgress: 'lexiup_word_progress',
  history: 'lexiup_study_history',
  customWords: 'lexiup_custom_words',
  saved: 'lexiup_saved_words',
};
const pendingKey = 'lexiup_pending_v3';
let storageError = false;
let protectedStorage = false;
function storageStatus(failed) {
  storageError = failed;
  $('#storage-status').textContent = failed
    ? 'Chưa lưu được trên thiết bị. Hãy xuất bản sao lưu trong Cài đặt trước khi đóng trang.'
    : '';
}
function unpack(raw, strict = false) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Dữ liệu không hợp lệ.');
  const { user, wordProgress: p, customWords: custom = [], history: log = [], saved = [] } = raw;
  if (
    !user ||
    typeof user !== 'object' ||
    Array.isArray(user) ||
    !p ||
    typeof p !== 'object' ||
    Array.isArray(p) ||
    ![custom, log, saved].every(Array.isArray)
  )
    throw Error('Thiếu hoặc sai định dạng dữ liệu LexiUp.');
  const result = {
    user: normalizeUser(user),
    wordProgress: normalizeProgress(p),
    history: normalizeHistory(log),
    customWords: [],
    saved: [],
  };
  if (
    strict &&
    (Object.keys(result.wordProgress).length !== Object.keys(p).length ||
      result.history.length !== log.length ||
      !['xp', 'streak', 'todayLearnedCount'].every(
        (k) => user[k] === undefined || result.user[k] === user[k],
      ) ||
      !Object.keys(user).some((k) => k in defaults))
  ) {
    throw Error('Tiến độ hoặc lịch sử học không hợp lệ.');
  }
  const names = new Set(builtIn.map((w) => normalizeAnswer(w.word)));
  const ids = new Set(builtIn.map((w) => w.id));
  for (const item of custom) {
    const w = normalizeCustomWord(item);
    if (
      !w ||
      ids.has(w.id) ||
      names.has(normalizeAnswer(w.word)) ||
      (strict && item.id && w.id !== item.id)
    ) {
      if (strict) throw Error('Có từ tự thêm bị trùng hoặc sai định dạng.');
      continue;
    }
    names.add(normalizeAnswer(w.word));
    ids.add(w.id);
    result.customWords.push(w);
  }
  result.saved = [...new Set(saved.filter((id) => ids.has(id)))];
  checkDailyResetAndStreak(result.user);
  return result;
}
function readLocal() {
  const data = {};
  try {
    for (const [name, key] of Object.entries(keys)) {
      const json = localStorage.getItem(key);
      const fallback = name === 'user' || name === 'wordProgress' ? {} : [];
      data[name] = json === null ? fallback : JSON.parse(json);
    }
    AppState = unpack(data);
    protectedStorage = false;
  } catch {
    // Do not replace unreadable browser data with an empty profile.
    protectedStorage = true;
    storageStatus(true);
  }
}
function persist(state = AppState) {
  if (protectedStorage && state === AppState) return false;
  const ok = StorageManager.setBatch(
    Object.fromEntries(Object.entries(keys).map(([name, key]) => [key, state[name]])),
  );
  if (ok) protectedStorage = false;
  storageStatus(!ok);
  return ok;
}
function boxOf(word) {
  return AppState.wordProgress[word.id]?.box || 0;
}
function due(word) {
  return boxOf(word) > 0 && AppState.wordProgress[word.id].nextReview <= Date.now();
}
const intervals = [0, 1, 3, 7, 14, 30];

// One write per answer. Repeated attempts must not change the interval or count a new word twice.
function recordAnswer(word, correct, first, practice) {
  const today = localDateKey(),
    u = AppState.user;
  checkDailyResetAndStreak();
  const old = AppState.wordProgress[word.id],
    box = old?.box || 0;
  if (first && !practice) {
    const next = correct ? Math.min(5, box + 1) : Math.max(1, box - 2);
    const now = Date.now();
    AppState.wordProgress[word.id] = {
      box: next,
      lastReview: now,
      nextReview: now + intervals[next] * 86400000,
      correctStreak: correct ? (old?.correctStreak || 0) + 1 : 0,
    };
    if (!box) u.todayLearnedCount++;
  }
  if (u.lastStudyDate !== today) {
    u.lastStudyDate = today;
    u.streak++;
  }
  const gain = correct ? 10 : 0;
  u.xp += gain;
  let entry = AppState.history.find((item) => item.date === today);
  if (!entry) {
    entry = { date: today, xp: 0, wordsCount: 0 };
    AppState.history.push(entry);
    AppState.history = AppState.history.slice(-365);
  }
  if (first) entry.wordsCount++;
  entry.xp += gain;
  persist();
}
function backup() {
  const date = localDateKey();
  const data = {
    app: 'LexiUp',
    version: '3.0',
    exportDate: date,
    exportedAt: new Date().toISOString(),
    ...AppState,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lexiup-backup-' + date + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  StorageManager.setBatch({ lexiup_last_backup_date: data.exportedAt });
  renderSettings();
  toast('Đã tạo bản sao lưu.');
}
