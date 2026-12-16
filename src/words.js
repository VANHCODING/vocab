function escapeHtml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
  );
}

function normalizeSearch(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

function normalizeAnswer(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[‐‑–—]/g, '-')
    .replace(/\s+/g, ' ');
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function shuffledCopy(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const otherIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[otherIndex]] = [result[otherIndex], result[index]];
  }
  return result;
}

function getDistractors(word, field, limit = 3, knownOnly = false) {
  if (!Number.isSafeInteger(limit) || limit <= 0) return [];
  const seen = new Set([
    normalizeAnswer(word[field] || ''),
    normalizeAnswer(word.word),
    normalizeAnswer(word.meaningVi),
  ]);
  const senseKeys = (value) =>
    String(value || '')
      .split(/[;,]/)
      .map((sense) => normalizeSearch(sense.replace(/\([^)]*\)/g, '')).trim())
      .filter((sense) => sense.length >= 4);
  const targetSenses = senseKeys(word.meaningVi);
  const synonymGroups = [
    ['look after', 'take care of'],
    ['get back', 'come back'],
    ['depend on', 'rely on'],
    ['find out', 'figure out', 'work out'],
    ['put off', 'postpone'],
    ['result in', 'lead to', 'give rise to', 'bring about', 'cause'],
    ['stem from', 'derive from', 'be attributed to'],
    ['be able to', 'be capable of'],
    ['even though', 'despite the fact that', 'although', 'though'],
    ['solve a problem', 'sort out', 'deal with', 'address an issue', 'resolve'],
    ['in addition', 'as well as'],
    ['give up', 'abandon'],
  ];
  const synonyms = synonymGroups.filter((group) => group.includes(word.word.toLowerCase())).flat();
  const ranked = [[], [], [], []];
  for (const item of getStudyVocabulary()) {
    if (item.id === word.id || acceptSpelling(item.word, word.word) || (knownOnly && !boxOf(item))) continue;
    const rank = (item.level === word.level ? 0 : 2) + (item.pos === word.pos ? 0 : 1);
    ranked[rank].push(item);
  }
  const selected = [];
  for (const bucket of ranked) {
    for (const item of shuffledCopy(bucket)) {
      if (
        synonyms.includes(item.word.toLowerCase()) ||
        senseKeys(item.meaningVi).some((sense) =>
          targetSenses.some((target) => sense.includes(target) || target.includes(sense)),
        )
      )
        continue;
      const value = normalizeAnswer(item[field] || '');
      const meaning = normalizeAnswer(item.meaningVi);
      if (!value || seen.has(value) || seen.has(meaning)) continue;
      seen.add(value);
      seen.add(meaning);
      selected.push(item);
      if (selected.length === limit) return selected;
    }
  }
  return selected;
}

function normalizeCustomWord(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const text = (key, limit = 2000) =>
    typeof input[key] === 'string' ? input[key].trim().slice(0, limit) : '';
  const word = text('word', 100);
  const meaningVi = text('meaningVi', 500);
  if (!word || !meaningVi || !/^[A-Za-z][A-Za-z0-9 '\-’]*$/.test(word)) return null;
  if (!['B1', 'B2', 'C1'].includes(input.level)) return null;
  const id = /^custom-[A-Za-z0-9-]+$/.test(input.id)
    ? input.id
    : 'custom-' +
      (globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2));
  return {
    id,
    word,
    meaningVi,
    level: input.level,
    pos: [
      'noun',
      'verb',
      'adjective',
      'adverb',
      'preposition',
      'conjunction',
      'pronoun',
      'determiner',
      'phrase',
      'phrasal verb',
    ].includes(input.pos)
      ? input.pos
      : 'phrase',
    ipa: text('ipa', 200),
    topic: 'own',
    definitionEn: text('definitionEn'),
    example: text('example'),
    exampleVi: text('exampleVi'),
    context: '[Tự thêm]',
    collocations: Array.isArray(input.collocations)
      ? input.collocations
          .filter((value) => typeof value === 'string')
          .slice(0, 20)
          .map((value) => value.slice(0, 200))
      : [],
    wordFamily: null,
    isCustom: true,
    reviewed: false,
    qualityIssues: [],
    examples: text('example') ? [{ en: text('example'), vi: text('exampleVi') }] : [],
  };
}

function findTargetSpan(example, word) {
  const escaped = String(word)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return null;
  const exact = new RegExp(`(^|[^A-Za-z])(${escaped})(?=$|[^A-Za-z])`, 'i').exec(example);
  if (exact) return { start: exact.index + exact[1].length, text: exact[2] };
  if (/\s/.test(word)) {
    const parts = word.trim().split(/\s+/);
    const tokens = [...example.matchAll(/[A-Za-z]+(?:['-][A-Za-z]+)*/g)];
    for (let tokenIndex = 0; tokenIndex <= tokens.length - parts.length; tokenIndex++) {
      const candidate = tokens.slice(tokenIndex, tokenIndex + parts.length);
      const matches = parts.every((part, partIndex) => {
        const token = candidate[partIndex];
        if (partIndex > 0) {
          const previous = candidate[partIndex - 1];
          if (!/^\s+$/.test(example.slice(previous.index + previous[0].length, token.index))) return false;
        }
        if (partIndex > 0 && partIndex < parts.length - 1)
          return token[0].toLowerCase() === part.toLowerCase();
        const span = findTargetSpan(token[0], part);
        return span?.start === 0 && span.text.length === token[0].length;
      });
      if (matches) {
        const start = candidate[0].index;
        const last = candidate[candidate.length - 1];
        return { start, text: example.slice(start, last.index + last[0].length) };
      }
    }
    return null;
  }
  const irregular = {
    be: ['am', 'is', 'are', 'was', 'were', 'been'],
    go: ['went', 'gone'],
    grow: ['grew', 'grown'],
    take: ['took', 'taken'],
    give: ['gave', 'given'],
    write: ['wrote', 'written'],
    rise: ['rose', 'risen'],
    freeze: ['froze', 'frozen'],
    lead: ['led'],
    seek: ['sought'],
    bear: ['bore', 'borne', 'born'],
  };
  const base = word.toLowerCase();
  const forms = [
    base + 's',
    base + 'es',
    base + 'd',
    base + 'ed',
    base + 'ing',
    ...(Object.hasOwn(irregular, base) ? irregular[base] : []),
  ];
  if (base.endsWith('e')) forms.push(base.slice(0, -1) + 'ing');
  if (base.endsWith('y')) forms.push(base.slice(0, -1) + 'ies', base.slice(0, -1) + 'ied');
  const doubled = new Set([
    'admit',
    'commit',
    'equip',
    'occur',
    'permit',
    'plan',
    'prefer',
    'refer',
    'regret',
    'rob',
    'run',
    'sit',
    'slip',
    'stop',
    'swim',
    'trip',
    'wrap',
    'dig',
    'drag',
    'drop',
    'fit',
    'grab',
    'rub',
    'chat',
    'clap',
    'nod',
    'tap',
    'tip',
    'map',
    'program',
    'scan',
    'beg',
    'infer',
  ]);
  if (doubled.has(base)) forms.push(base + base.at(-1) + 'ed', base + base.at(-1) + 'ing');
  const extraForms = {
    shine: ['shone', 'shined'],
    sink: ['sank', 'sunk'],
    spring: ['sprang', 'sprung'],
    feel: ['felt'],
    hold: ['held'],
    keep: ['kept'],
    build: ['built'],
    find: ['found'],
    buy: ['bought'],
    tell: ['told'],
    think: ['thought'],
    send: ['sent'],
    bring: ['brought'],
    catch: ['caught'],
    teach: ['taught'],
    leave: ['left'],
    lose: ['lost'],
    stand: ['stood'],
    understand: ['understood'],
    fall: ['fell', 'fallen'],
    draw: ['drew', 'drawn'],
    choose: ['chose', 'chosen'],
    speak: ['spoke', 'spoken'],
    drive: ['drove', 'driven'],
    fly: ['flew', 'flown'],
    break: ['broke', 'broken'],
    wind: ['wound'],
    lie: ['lying', 'lay', 'lain', 'lied'],
    leaf: ['leaves'],
    life: ['lives'],
    knife: ['knives'],
    wife: ['wives'],
    child: ['children'],
    person: ['people'],
    foot: ['feet'],
    tooth: ['teeth'],
    woman: ['women'],
    man: ['men'],
  };
  forms.push(...(Object.hasOwn(extraForms, base) ? extraForms[base] : []));
  const irregularNouns = {
    breed: ['bred'],
    undergo: ['underwent', 'undergone'],
    hypothesis: ['hypotheses'],
    stimulus: ['stimuli'],
    dig: ['dug'],
    swear: ['swore', 'sworn'],
    mistake: ['mistook', 'mistaken'],
    see: ['saw', 'seen'],
    oversee: ['oversaw', 'overseen'],
    shelf: ['shelves'],
    forbid: ['forbade', 'forbidden'],
    phenomenon: ['phenomena'],
    criterion: ['criteria'],
  };
  if (Object.hasOwn(irregularNouns, base)) forms.push(...irregularNouns[base]);
  const tokenPattern = /[A-Za-z]+(?:['-][A-Za-z]+)*/g;
  let token;
  while ((token = tokenPattern.exec(example))) {
    if (forms.includes(token[0].toLowerCase())) return { start: token.index, text: token[0] };
  }
  return null;
}

function highlightTargetWord(example, word) {
  const text = String(example || '');
  const span = findTargetSpan(text, word);
  if (!span) return escapeHtml(text);
  return (
    escapeHtml(text.slice(0, span.start)) +
    '<strong class="ex-highlight">' +
    escapeHtml(span.text) +
    '</strong>' +
    escapeHtml(text.slice(span.start + span.text.length))
  );
}

// Compare spelling alternatives only for known pairs. "check in" and "check-in" have different roles.
const spellings = new Map();
for (const pair of [
  'centre center',
  'tyre tire',
  'neighbourhood neighborhood',
  'favour favor',
  'harbour harbor',
  'flavour flavor',
  'honour honor',
  'humour humor',
  'labour labor',
  'litre liter',
  'licence license',
  'memorise memorize',
  'memorisation memorization',
  'behaviour behavior',
  'recognise recognize',
  'urbanisation urbanization',
  'apologise apologize',
  'summarise summarize',
  'emphasise emphasize',
  'specialise specialize',
  'criticise criticize',
  'civilisation civilization',
  'globalisation globalization',
  'maximise maximize',
  'minimise minimize',
  'stabilise stabilize',
  'utilise utilize',
  'prioritise prioritize',
  'organised organized',
  'organiser organizer',
  'colourful colorful',
  'sceptical skeptical',
  'artefact artifact',
  'ageing aging',
  'archaeology archeology',
  'archaeological archeological',
  'paycheque paycheck',
  'analyse analyze',
]) {
  const [uk, us] = pair.split(' ');
  spellings.set(uk, us);
  spellings.set(us, uk);
}
function acceptSpelling(value, expected) {
  const typed = normalizeAnswer(value),
    canonical = normalizeAnswer(expected);
  return typed === canonical || typed === spellings.get(canonical);
}
