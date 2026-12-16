const PLACEMENT_QUESTIONS = [
  {
    level: 'B1',
    prompt: 'Từ nào có nghĩa là "điểm đến trong chuyến đi"?',
    options: ['destination', 'departure', 'luggage', 'ingredient'],
    answer: 'destination',
    explanation: 'destination /ˌdestɪˈneɪʃn/ · điểm đến.',
  },
  {
    level: 'B1',
    prompt: '"She felt _____ about speaking English in front of an audience."',
    options: ['anxious', 'routine', 'receipt', 'discount'],
    answer: 'anxious',
    explanation: 'anxious /ˈæŋkʃəs/ · lo âu, hồi hộp.',
  },
  {
    level: 'B1',
    prompt: '"Keep your _____ in case you need to return the item."',
    options: ['receipt', 'recipe', 'salary', 'habit'],
    answer: 'receipt',
    explanation: 'receipt là biên lai thanh toán.',
  },
  {
    level: 'B2',
    prompt: '"Wind is a _____ source of energy."',
    options: ['renewable', 'obsolete', 'vulnerable', 'recession'],
    answer: 'renewable',
    explanation: 'renewable energy · năng lượng tái tạo.',
  },
  {
    level: 'B2',
    prompt: '"Commuting by electric bus minimizes your carbon _____."',
    options: ['footprint', 'fingerprint', 'breakthrough', 'monopoly'],
    answer: 'footprint',
    explanation: 'carbon footprint · dấu chân carbon.',
  },
  {
    level: 'B2',
    prompt: '"Warehouse _____ increases manufacturing speed."',
    options: ['automation', 'automatically', 'automate', 'automotive'],
    answer: 'automation',
    explanation: 'automation /ˌɔːtəˈmeɪʃn/ · sự tự động hóa.',
  },
  {
    level: 'B2',
    prompt: 'Từ nào có nghĩa là "lỗi thời, không còn được sản xuất hay sử dụng"?',
    options: ['obsolete', 'mandatory', 'civic', 'demographic'],
    answer: 'obsolete',
    explanation: 'obsolete /ˈɒbsəliːt/ · lỗi thời, out of date.',
  },
  {
    level: 'C1',
    prompt: 'Từ học thuật nào có nghĩa là "có mặt ở khắp mọi nơi cùng một lúc"?',
    options: ['ubiquitous', 'paradoxical', 'equivocal', 'intrinsic'],
    answer: 'ubiquitous',
    explanation: 'ubiquitous /juːˈbɪkwɪtəs/ · phổ biến khắp nơi, omnipresent.',
  },
  {
    level: 'C1',
    prompt: '"Breakthroughs in AI will _____ the way for revolutionary discoveries."',
    options: ['pave', 'make', 'open', 'bring'],
    answer: 'pave',
    explanation: 'pave the way for · mở đường cho điều gì phát triển.',
  },
  {
    level: 'C1',
    prompt: '"Subsequent archaeological discoveries helped _____ the claim of the historian."',
    options: ['corroborate', 'procrastinate', 'curtail', 'relinquish'],
    answer: 'corroborate',
    explanation: 'corroborate /kəˈrɒbəreɪt/ · chứng thực, củng cố bằng chứng thực nghiệm.',
  },
];

let testAnswers = [];
function placement() {
  testAnswers = [];
  showTestQuestion();
}
function showTestQuestion() {
  const index = testAnswers.length,
    q = PLACEMENT_QUESTIONS[index];
  if (q) {
    openDialog(
      'Kiểm tra trình độ',
      `<div class="muted">Câu ${index + 1} / 10</div>${bar(index, 10)}
      <h3 class="prompt">${esc(q.prompt)}</h3>${choices(shuffledCopy(q.options), 'testAnswer')}`,
    );
    return;
  }
  const score = testAnswers.filter((a, i) => a === PLACEMENT_QUESTIONS[i].answer).length;
  const level = score >= 8 ? 'C1' : score >= 5 ? 'B2' : 'B1';
  Object.assign(AppState.user, { placementScore: score, placementLevel: level });
  persist();
  openDialog(
    'Kết quả kiểm tra',
    `<h2>${score} / 10 câu đúng</h2>
    <p>Gợi ý học cấp ${level}. Bài kiểm tra ngắn chỉ giúp chọn điểm bắt đầu.</p>
    <details><summary>Xem lại đáp án</summary>${testAnswers
      .map((v, i) => {
        const q = PLACEMENT_QUESTIONS[i];
        return `<p>${i + 1}. ${esc(q.prompt)}</p><strong class="${v === q.answer ? '' : 'danger'}">${esc(v)}</strong> · ${esc(q.explanation)}`;
      })
      .join(
        '',
      )}</details><div class="foot">${button('close', 'Đóng')}${button('useLevel', 'Chọn cấp ' + level, 'btn primary', level)}</div>`,
  );
  if (page === 'settings') renderSettings();
}
