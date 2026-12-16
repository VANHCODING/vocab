const paths = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  library: 'M4 4v16M9 4v16m5-15 5 15',
  progress: 'M5 20v-7m7 7V4m7 16V9',
  settings:
    'M10 2h4l.6 2.6 2 .9 2.3-1.2 2.1 3.4-2 2v4.5l2 2-2.1 3.4-2.3-1.2-2 .9L14 22h-4l-.6-2.7-2-.9-2.3 1.2L3 16.2l2-2V9.7l-2-2 2.1-3.4 2.3 1.2 2-.9Z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7 7-7-7 7-7',
  right: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  review: 'M3 11a9 9 0 1 1 2 7m-2-7 5-1M3 11l-1-5m10 1v5l3 2',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  speaker: 'M3 9v6h4l5 4V5L7 9Zm13-1a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
  plus: 'M5 12h14M12 5v14',
  close: 'm6 6 12 12m0-12L6 18',
  check: 'm4 12 5 5L20 6',
  test: 'M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9Zm0 11 2 2 5-5',
  save: 'M6 3H18a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
  book: 'M12 6C9 4 6 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15',
  target: 'M21 12a9 9 0 1 1-9-9m4 9a4 4 0 1 1-4-4m0 4 9-9m-4 0v4h4',
  download: 'M4 16v4h16v-4m-8-1V3M7 10l5 5 5-5',
  upload: 'M4 16v4h16v-4M12 3v12M7 8l5-5 5 5',
  edit: 'm4 15 12-12 5 5L9 20l-6 1Zm9-9 5 5',
  trash: 'M3 6h18m-16 0 1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
};
function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${['progress', 'library'].includes(name) ? 2.6 : 1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
const brand =
  '<svg width="39" height="42" viewBox="0 0 40 40" aria-hidden="true"><path fill="#10b69a" d="M1 9Q12 9 19 16V37Q11 31 1 31Z"/><path fill="#008b79" d="M39 9Q28 9 21 16V37Q29 31 39 31Z"/><path d="M20 13Q18 3 29 1Q30 10 20 13" fill="#15ba91"/><path d="M17 12Q10 10 10 3Q17 4 17 12" fill="#ffb335"/></svg>Lexi<span>Up</span>';
const flame =
  '<svg width="21" height="24" viewBox="0 0 24 26" aria-hidden="true"><path fill="#ff803d" d="M11 1Q21 7 21 16a9 9 0 1 1-18 0q0-4 4-9l1 5q5-5 3-11"/><path fill="#ffda63" d="M12 12q8 8 1 11q-7 1-5-6l2 1z"/></svg>';
const bolt =
  '<svg width="20" height="22" viewBox="0 0 20 24" aria-hidden="true"><path d="M12 2 2 14h7l-1 8 10-12h-7Z" fill="#ffc439" stroke="#ffb219" stroke-width="2.6" stroke-linejoin="round"/></svg>';
const sun =
  '<svg class="sun" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="10" fill="#ffbe34"/><path d="M18 1v4m0 26v4M1 18h4m26 0h4M6 6l3 3m18 18 3 3M6 30l3-3M27 9l3-3" stroke="#ffaf25" stroke-width="3" stroke-linecap="round"/></svg>';

// Small spot illustrations for the subject index
const art = {
  e: [
    '#e6efff',
    '<path fill="#4f74ca" d="M4 14h40v25H4z"/><path fill="#95bdff" d="M7 11q10-1 17 4v26q-8-5-17-5m34-25q-10-1-17 4v26q8-5 17-5"/><path fill="#fff" d="M9 7q8 0 15 6v25q-5-5-15-6"/><path fill="#ecf6ff" d="M39 7q-8 0-15 6v25q5-5 15-6"/><path d="m29 10 5-2v16l-3-2-2 3Z" fill="#ff9757"/><path d="m12 15 8 3m-8 3 8 3m-8 3 8 3" stroke="#91b3eb" stroke-width="2"/>',
  ],
  n: [
    '#dcf6e9',
    '<path d="M9 37C-1 8 27 16 37 4Q47 39 12 39Z" fill="#42be80"/><path d="M37 4Q34 30 10 38Q48 42 37 4" fill="#179969"/><path d="M6 42 30 15m-12 14v-7m5 2h7" stroke="#147958" fill="none" stroke-width="2.6" stroke-linecap="round"/>',
  ],
  m: [
    '#fff1d8',
    '<g fill="#e7a029"><rect x="4" y="26" width="24" height="14" rx="3"/><ellipse cx="16" cy="26" rx="12" ry="4"/></g><path d="M4 29q11 5 24 0M4 34q11 5 24 0" fill="none" stroke="#ffdc64" stroke-width="2"/><circle cx="29" cy="21" r="15" fill="#f5a832"/><circle cx="29" cy="19" r="14" fill="#ffcd4f" stroke="#ffe493" stroke-width="2"/><path d="M33 14q-9-4-9 2q0 3 5 3t4 4q-1 4-9 1m5-14v18" fill="none" stroke="#bf791d" stroke-width="2.6" stroke-linecap="round"/>',
  ],
  h: [
    '#ffeaec',
    '<path fill="#f77480" d="M24 42Q-3 22 7 11Q14 3 24 13Q34 3 41 11Q51 22 24 42"/><path fill="#dc5165" d="M24 42Q47 19 37 8Q57 17 24 42"/><path stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round" d="M6 24h11l4-7 5 14 4-7h11"/>',
  ],
  t: [
    '#eeeaff',
    '<rect x="6" y="8" width="36" height="28" rx="3" fill="#695cb9"/><path fill="#b1a5fa" d="M9 11h30v21H9z"/><path fill="#8c7cde" d="M2 35h44q0 5-5 5H7q-5 0-5-5"/><path d="m19 17-5 5 5 4m10-9 5 5-5 4m-4-11-3 13" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round"/>',
  ],
  s: [
    '#ffebdf',
    '<circle fill="#ffb155" cx="13" cy="18" r="6"/><circle fill="#ffb155" cx="35" cy="18" r="6"/><path fill="#ffad58" d="M2 35q0-12 11-12t11 12m0 0q0-12 11-12t11 12"/><circle cx="24" cy="14" r="8" fill="#f77846"/><path fill="#ee713b" d="M10 39q1-15 14-15t14 15Z"/>',
  ],
  j: [
    '#f8ede2',
    '<rect x="16" y="7" width="16" height="14" rx="3" stroke="#966139" stroke-width="4" fill="none"/><rect x="4" y="14" width="40" height="27" rx="5" fill="#b97149"/><path d="M4 19q0-6 6-6h28q6 0 6 6v5q-19 9-40 0Z" fill="#de9965"/><rect x="20" y="24" width="8" height="9" rx="2" fill="#ffdc7b"/>',
  ],
  v: [
    '#dcf4fe',
    '<circle cx="24" cy="24" r="19" fill="#59baf0"/><path d="M8 15 18 6l9-1 4 7-9 3-4 7 6 3 4 6-8 11-5-14-9-7m35-5-9 4-1 6 10 5" fill="#6ed7a9"/><path d="m17 21 6-3L40 8l-8 17-4 6-2-8Z" fill="#fff"/>',
  ],
  r: [
    '#e3edf9',
    '<path d="M18 7v12L6 38q-1 4 4 4h28q5 0 4-4L30 19V7" fill="#a5d6f4"/><path fill="#428dea" d="M17 26q6-3 14 0l8 13H9Z"/><path d="M16 7h16" stroke="#4086cb" stroke-width="5" stroke-linecap="round"/><circle cx="23" cy="32" r="2.5" fill="white"/><circle cx="26" cy="20" r="2" fill="white"/>',
  ],
};
Object.assign(art, {
  c: [
    '#dcf6ef',
    '<path fill="#42bfad" d="M24 6q20 0 20 16T23 38l-12 6 2-9Q4 32 4 22T24 6"/><path fill="none" stroke="white" stroke-linecap="round" stroke-width="3" d="M14 18h20M14 25h14"/>',
  ],
  a: [
    '#ffebde',
    '<path fill="#ffb477" d="M22 5C-4 5-2 44 23 44Q31 44 29 36Q27 29 37 29C52 29 44 5 22 5"/><circle cx="18" cy="31" r="5" fill="#ffebde"/><circle cx="12" cy="20" r="4" fill="#d6654b"/><circle cx="22" cy="13" r="4" fill="#477bdf"/><circle cx="33" cy="17" r="4" fill="#21ab84"/>',
  ],
  b: [
    '#def6e8',
    '<path d="M25 37Q19 27 26 19" stroke="#318558" stroke-width="3" fill="none"/><path d="M23 23Q22 4 43 6Q42 23 23 23" fill="#37b572"/><path d="M22 30Q4 31 5 14Q21 13 22 30" fill="#89c957"/><path d="M5 41q18-16 38 0Z" fill="#b7815c"/>',
  ],
  p: [
    '#fff1d2',
    '<circle cx="24" cy="24" r="19" fill="#ffc955"/><path stroke="#904916" fill="none" stroke-width="3" stroke-linecap="round" d="M17 20v2m14-2v2M16 28q8 10 16 0"/>',
  ],
  i: [
    '#fff2db',
    '<path fill="#ffbf42" d="M17 35C17 29 9 27 9 17a15 14 0 1 1 30 0c0 10-8 12-8 18Z"/><path d="m17 18 7 6 7-6m-7 6v10" fill="none" stroke="white" stroke-width="3"/><rect x="17" y="34" width="14" height="10" rx="4" fill="#5684ae"/><path d="M16 38h16" stroke="#c9d9ec" stroke-width="2"/>',
  ],
  f: [
    '#ffe7de',
    '<path fill="#ffc682" d="M8 21 24 7l16 14v21H8Z"/><path d="M5 22 24 6l19 16" fill="none" stroke="#e6694f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path fill="#ae6244" d="M19 42V28h10v14"/>',
  ],
  g: [
    '#e6ecff',
    '<circle cx="24" cy="24" r="20" fill="#ff995c"/><path fill="none" stroke-width="2.4" d="M8 12q14 0 16 12t16 12M9 37q16 2 28-28M14 6q-4 10 8 21t19 5M5 24Q19 21 24 5m0 38q4-16 19-19" stroke="#a45338"/>',
  ],
  d: [
    '#ffecdf',
    '<path fill="#f37256" d="M24 15Q3 7 6 26Q9 47 24 41Q40 47 42 25Q44 7 24 15Z"/><path fill="#48b87b" d="M24 15Q23 2 9 4Q12 16 24 15"/><path stroke="#995735" stroke-width="3" d="M24 17q1-9 6-12"/><path stroke="#ffb9a1" stroke-width="4" stroke-linecap="round" d="M15 20q-4 2-3 7" fill="none"/>',
  ],
  l: [
    '#eeebff',
    '<path stroke="#7664b2" stroke-width="5" d="M12 19v18m12-18v18m12-18v18"/><path fill="#9888db" d="M24 4 3 15v3h42v-3ZM6 36h36v6H6Z"/><circle cx="24" cy="12" r="3" fill="#fff"/>',
  ],
  u: [
    '#ffedec',
    '<circle cx="22" cy="26" r="18" fill="#eb6865"/><circle cx="22" cy="26" r="12" fill="white"/><circle cx="22" cy="26" r="7" fill="#eb6865"/><path stroke="#426889" stroke-width="3" d="M22 26 40 8"/><path fill="#477faa" d="M32 16V9l7-6v6h6l-6 7Z"/>',
  ],
  o: [
    '#e3f4ff',
    '<path fill="#488bdd" d="M6 14h7q5 9 12 3l11 10 6 2q4 1 2 8H5Z"/><path d="m26 21-4 4m9 0-4 4" stroke="white" stroke-width="3"/><path d="M4 38h40" stroke="#94bdec" stroke-width="6"/>',
  ],
  x: [
    '#e2f6eb',
    '<path stroke="#8bd5af" stroke-width="7" d="M10 41V29m13 12V24m13 17V18"/><path d="m6 22 12-10 7 4L39 5m-10 0h10v10" stroke="#20996e" stroke-width="4" fill="none" stroke-linejoin="round"/>',
  ],
  w: [
    '#ede9ff',
    '<path fill="#836bd7" d="M4 18 13 7h22l9 11-20 24Z"/><path fill="#ae9bf5" d="M4 18 14 7h20l10 11Z"/><path fill="#d5cbfd" d="M15 18 24 7l9 11Z"/><path fill="#a28ef0" d="m15 18 9 24 9-24Z"/>',
  ],
  q: [
    '#e5effc',
    '<path fill="#7a9fde" d="M6 6v36h36Zm7 17 12 12H13Z" fill-rule="evenodd"/><path d="M6 15h4m-4 6h4m-4 6h4m-4 6h4" stroke="#365e9e" stroke-width="2"/>',
  ],
  y: [
    '#ffebe5',
    '<circle cx="24" cy="24" r="20" fill="#f58b73"/><circle cx="24" cy="24" r="15" fill="white"/><path d="M24 14v11l8 4" fill="none" stroke="#8f483c" stroke-width="3" stroke-linecap="round"/>',
  ],
  k: [
    '#eeeaff',
    '<g transform="rotate(45 24 24)" fill="none" stroke-width="5"><rect x="15" y="3" width="18" height="24" rx="9" stroke="#7553cb"/><rect x="15" y="21" width="18" height="24" rx="9" stroke="#ae91ec"/></g>',
  ],
  z: [
    '#e3f2fe',
    '<path d="M29 29 42 42" stroke="#406cab" stroke-width="7" stroke-linecap="round"/><circle cx="20" cy="20" r="14" stroke="#71a0de" fill="#fff" stroke-width="5"/><path d="m13 19 5 5 9-9" stroke="#40bb98" stroke-width="3" fill="none"/>',
  ],
  own: [
    '#fff1dd',
    '<path fill="#ffbf3f" d="M6 42 9 30 32 7l9 9-23 23Z"/><path fill="#b77a42" d="M6 42 8 35l5 5Z"/><path d="m32 7 4-4 9 9-4 4Z" fill="#d2635d"/>',
  ],
});
function spot(key) {
  const [bg, content] = art[key];
  return `<span class="spot" aria-hidden="true" style="background:${bg}"><svg viewBox="0 0 48 48">${content}</svg></span>`;
}
