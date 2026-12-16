// Run via playwright-cli against the local development server. Never use a learner's profile.
async (source) => {
  const browser = source.context().browser();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const base = 'http://127.0.0.1:8176/';
  const errors = [],
    passes = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);

  const check = (cond, title) => {
    if (!cond) throw Error(title);
    passes.push(title);
  };
  const act = (name, value) =>
    page
      .locator('[data-act="' + name + '"]' + (value ? '[data-value="' + value + '"]' : ''))
      .filter({ visible: true })
      .first()
      .click();
  const btn = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const state = () =>
    page.evaluate(() => ({
      user: AppState.user,
      progress: AppState.wordProgress,
      custom: AppState.customWords.length,
      saved: AppState.saved.length,
      hist: AppState.history,
    }));
  try {
    await page.goto(base);
    await page.evaluate(() => {
      localStorage.setItem(
        'lexiup_user_state',
        JSON.stringify({
          xp: 120,
          dailyGoal: 5,
          theme: 'light',
          speechEnabled: false,
          soundEffectsEnabled: false,
          studyFocus: 'ielts',
          studyLevel: 'B1',
        }),
      );
    });
    await page.reload();
    check(
      await page.evaluate(
        () =>
          pool.length === 1094 &&
          builtIn.length === 2902 &&
          new Set(builtIn.map((w) => w.id)).size === 2902 &&
          builtIn.every(
            (w) =>
              normalizeProgress({ [w.id]: { box: 1, nextReview: 0, lastReview: 1 } })[w.id] &&
              w.ipa &&
              w.example &&
              w.exampleVi &&
              w.meaningVi,
          ),
      ),
      'All IDs, count, IPA and examples',
    );
    check(
      await page.evaluate(() => AppState.user.xp === 120 && AppState.user.dailyGoal === 5),
      'Old preferences',
    );
    await act('topic', 'n');
    await page.locator('#search').fill('khi hau');
    check(
      (await page.locator('.wordlink strong').allTextContents()).includes('climate'),
      'Search without accents',
    );
    await page.getByText('climate', { exact: true }).first().click();
    await page.locator('dialog .wordinfo [data-act=save]').click();
    await act('one');
    await page.keyboard.press('Enter');

    await page.locator('.option').filter({ hasNotText: 'khí hậu' }).first().click();
    check((await state()).user.todayLearnedCount === 1, 'Initial answer scored once');
    await page.keyboard.press('Escape');
    await act('pause');
    await page.reload();
    await act('resume');
    await act('next');
    await page.locator('.option').filter({ hasText: 'khí hậu' }).first().click();
    await act('next');
    const a = await state();
    check(
      a.saved === 1 &&
        a.user.xp === 130 &&
        a.user.todayLearnedCount === 1 &&
        a.user.streak === 1 &&
        a.hist[0].wordsCount === 1 &&
        a.progress['ielts-climate'].box === 1,
      'Pause reload retry, XP, streak and history',
    );

    await btn('Trang chủ');
    await act('learn');
    check(await page.evaluate(() => session.total === 4), 'Respects remaining daily goal');
    for (let i = 0; i < 4; i++) {
      await act('quiz');
      if (await page.locator('#reply').count())
        await page.locator('#reply').fill(await page.evaluate(() => answer));
      if (await page.locator('#reply').count()) await page.keyboard.press('Enter');
      else if (await page.locator('.pairs').count()) {
        const ids = await page
          .locator('[data-side=left]')
          .evaluateAll((els) => els.map((el) => el.dataset.value));
        for (const id of ids) {
          await page.locator('[data-side=left][data-value="' + id + '"]').click();
          await page.locator('[data-side=right][data-value="' + id + '"]').click();
        }
      } else {
        const correctIndex = await page.evaluate(
          () => [...document.querySelectorAll('.option')].findIndex((b) => b.dataset.value === answer) + 1,
        );
        await page.keyboard.press(String(correctIndex));
      }
      await act('next');
    }
    const b = await state();
    check(b.user.todayLearnedCount === 5 && b.user.xp === 170, 'Full session');
    await btn('Trang chủ');
    await act('practice');
    await page.evaluate(() => quiz(byId.get(session.queue[0]), false, 'match'));
    const ids = await page
      .locator('[data-side=left]')
      .evaluateAll((els) => els.map((el) => el.dataset.value));
    for (const id of ids) {
      await page.locator('[data-side=left][data-value="' + id + '"]').click();
      await page.locator('[data-side=right][data-value="' + id + '"]').click();
    }
    check(
      ids.length === 4 && JSON.stringify((await state()).progress) === JSON.stringify(b.progress),
      'Practice matching leaves SRS unchanged',
    );
    await act('exit');
    await act('end');
    await btn('Tiến độ');
    await page.locator('#focus').selectOption('all');
    await btn('Thư viện');
    await act('bookmarks');
    check((await page.locator('.wordrow').count()) === 1, 'Bookmarks persisted');
    await act('add');
    await page.locator('input[name=word]').fill('morning routine');
    await page.locator('input[name=meaningVi]').fill('thói quen buổi sáng');
    await btn('Lưu từ');
    check((await state()).custom === 1, 'Add custom word');
    await btn('Cài đặt');
    await page.locator('[data-setting=theme]').selectOption('dark');
    await act('test');
    for (let i = 0; i < 10; i++)
      await act('testAnswer', await page.evaluate((i) => PLACEMENT_QUESTIONS[i].answer, i));
    await act('useLevel');
    check((await state()).user.studyLevel === 'C1', 'Placement');

    await btn('Cài đặt');
    const download = page.waitForEvent('download');
    await act('backup');
    const file = await download;
    const path = await file.path();
    await page.getByText('Đặt lại dữ liệu', { exact: true }).click();
    await act('reset', 'all');
    await page.locator('#confirmText').fill('XOA');
    await btn('Xác nhận');
    check((await state()).custom === 0, 'Reset');
    await btn('Cài đặt');
    await act('import');
    await page.locator('#pasted').fill('{"app":"LexiUp","user":{},"wordProgress":{"ox-0001":{}}}');
    await page.locator('#preview').click();
    check(!!(await page.locator('dialog [role=alert]').textContent()), 'Reject invalid backup');
    await page.locator('#file').setInputFiles(path);
    await page.locator('#preview').click();
    await page.locator('#restore').click();
    const restored = await state();
    check(
      restored.custom === 1 &&
        restored.saved === 1 &&
        restored.user.xp === 180 &&
        restored.user.theme === 'dark',
      'Backup roundtrip',
    );
    await btn('Cài đặt');
    await act('import');
    await page
      .locator('#pasted')
      .fill(
        JSON.stringify({
          app: 'LexiUp',
          version: '2.1',
          user: {
            xp: 980,
            studyLevel: 'B2',
            studyFocus: 'all',
            speechEnabled: false,
            soundEffectsEnabled: false,
          },
          wordProgress: { 'ox-0001': { box: 4, correctStreak: 1, lastReview: 100, nextReview: 200 } },
        }),
      );
    await page.locator('#preview').click();
    await page.locator('#restore').click();
    await act('review');
    await page.evaluate(() => quiz(byId.get(session.queue[0]), false, 'type'));
    await page.locator('#reply').fill('wrong');
    await page.keyboard.press('Enter');
    await act('next');
    await page.locator('.option').filter({ hasText: 'viết tắt của advertisement' }).click();
    await act('next');
    const c = await state();
    check(
      c.progress['ox-0001'].box === 2 && c.user.todayLearnedCount === 0 && c.user.xp === 990,
      'v2.1 restore, due review across levels and retry penalty',
    );
    await page.reload();
    check((await state()).user.xp === 990, 'Local persistence');
    check(
      await page.evaluate(
        () => acceptSpelling('Center', 'centre') && !acceptSpelling('check-in', 'check in'),
      ),
      'Spelling alternatives',
    );
    check(
      await page.evaluate(() =>
        [...builtIn, ...reading].every(
          (w) => findTargetSpan(w.example, w.word) && !wordInfo(w).includes('undefined'),
        ),
      ),
      'Examples and flashcards',
    );
    await page.setViewportSize({ width: 1280, height: 900 });
    await act('go', 'library');
    await page.locator('#search').fill('center');
    check(
      (await page.locator('.wordlink strong').allTextContents()).includes('centre'),
      'Search by spelling variant',
    );
    await act('go', 'home');
    await act('learn');
    await page.goBack();
    check((await page.locator('[data-act=resume]').count()) === 1, 'Browser Back pauses a lesson');
    await act('resume');
    await act('exit');
    await act('end');
    check(
      await page.evaluate(() => {
        for (const size of ['sm', 'md', 'lg']) {
          AppState.user.fontSize = size;
          applySettings();
          for (const route of ['home', 'library', 'progress', 'settings']) {
            go(route, true);
            if (document.documentElement.scrollWidth > innerWidth) return false;
          }
        }
        return true;
      }),
      'Desktop pages fit at all font settings',
    );
  } catch (e) {
    errors.push(
      e.message,
      await page
        .locator('body')
        .innerText()
        .then((s) => s.slice(0, 350)),
    );
  } finally {
    await context.close();
  }
  if (errors.length) throw Error(errors.join('\n'));
  return passes;
}
