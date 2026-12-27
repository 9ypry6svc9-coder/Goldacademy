import { test, expect } from '@playwright/test';

test.describe('Gold English Academy V2 browser acceptance', () => {
  test('mobile lesson flow, validation, persistence, notes, and backup download', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page).toHaveTitle(/Gold English Academy V2/);
    await expect(page.locator('#levelGrid .level')).toHaveCount(8);
    await expect(page.locator('#lessonList .lesson')).toHaveCount(12);

    await page.getByRole('button', { name: /Tiếp tục hành trình/ }).click();
    await expect(page.locator('#lessonView')).toHaveClass(/active/);
    await expect(page.locator('#lessonContent h2')).toHaveText('Hello, New Friend');

    await page.locator('[data-answer="1"]').click();
    await page.locator('#completeBtn').click();
    await expect(page.locator('#lessonMessage')).toContainText('trả lời đúng');
    await expect(page.locator('#xpStat')).toHaveText('0');

    await page.locator('[data-answer="0"]').click();
    await page.locator('#completeBtn').click();
    await expect(page.locator('#xpStat')).toHaveText('80');
    await expect(page.locator('#doneStat')).toHaveText('1/96');

    await page.locator('#warmup').fill('I am learning English every day.');
    await page.locator('#writing').fill('My name is Alex.');
    await page.locator('#reflection').fill('I learned new words.');
    await page.locator('#saveNotes').click();
    await expect(page.locator('#lessonMessage')).toContainText('Đã lưu ghi chú');

    await page.reload();
    await expect(page.locator('#xpStat')).toHaveText('80');
    await expect(page.locator('#doneStat')).toHaveText('1/96');
    await page.getByRole('button', { name: /Tiếp tục hành trình/ }).click();
    await expect(page.locator('#lessonContent h2')).toHaveText('My Family');
    await page.locator('#backBtn').click();
    await page.locator('#lessonList .lesson').first().click();
    await expect(page.locator('#warmup')).toHaveValue('I am learning English every day.');
    await expect(page.locator('#writing')).toHaveValue('My name is Alex.');
    await expect(page.locator('#reflection')).toHaveValue('I learned new words.');

    // Export controls live on the home view, so return there before downloading.
    await page.locator('#backBtn').click();
    await expect(page.locator('#homeView')).toHaveClass(/active/);
    await expect(page.locator('#exportBtn')).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#exportBtn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^gold-academy-v2-backup-.*\.json$/);
    expect(pageErrors).toEqual([]);
  });

  test('desktop navigation tabs render', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/');
    await expect(page.locator('#homeView')).toHaveClass(/active/);
    await page.locator('[data-nav="review"]').click();
    await expect(page.locator('#reviewView')).toHaveClass(/active/);
    await page.locator('[data-nav="profile"]').click();
    await expect(page.locator('#profileView')).toHaveClass(/active/);
    await expect(page.locator('#badges')).toBeVisible();
    await page.locator('[data-nav="home"]').click();
    await expect(page.locator('#homeView')).toHaveClass(/active/);
  });

  test('learning zones respond to interaction', async ({ page }) => {
    await page.goto('/');
    await page.locator('#featureGrid [data-module="0"]').click();
    await expect(page.locator('#moduleContent h2')).toContainText('Reading Room');
    await page.locator('[data-story="0"]').click();
    await expect(page.locator('#storyFeedback')).toContainText('Correct');
    await page.locator('#moduleBack').click();
    await page.locator('#featureGrid [data-module="3"]').click();
    const grammarCard = page.locator('#moduleContent [data-correct-answer]');
    const correctGrammarIndex = await grammarCard.getAttribute('data-correct-answer');
    await grammarCard.locator('[data-grammar="' + correctGrammarIndex + '"]').click();
    await expect(page.locator('#grammarFeedback')).toContainText('Correct');
  });
});

test('all six lesson skill shortcuts open the matching learning zone with current lesson content', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Tiếp tục hành trình/ }).click();
  const expected = [
    ['0', 'Reading Room', 'Hello, New Friend'],
    ['1', 'Listening Lab', 'Hello, New Friend'],
    ['2', 'Speaking Lab', 'Hello, New Friend'],
    ['7', 'Homework Center', 'Hello, New Friend'],
    ['4', 'Word Quest', 'Hello, New Friend'],
    ['3', 'Grammar Battle', 'Hello, New Friend']
  ];
  for (const [skill, title, lesson] of expected) {
    await page.locator('[data-skill="' + skill + '"]').click();
    await expect(page.locator('#moduleView')).toHaveClass(/active/);
    await expect(page.locator('#moduleContent h2')).toContainText(title);
    await page.locator('#moduleBack').click();
    await expect(page.locator('#homeView')).toHaveClass(/active/);
    await page.getByRole('button', { name: /Tiếp tục hành trình/ }).click();
  }
});

test('reading, listening and grammar zones use the selected lesson material', async ({ page }) => {
  await page.goto('/');
  await page.locator('#levelGrid .level').nth(1).click();
  await page.locator('#lessonList .lesson').nth(2).click();
  const lessonTitle = await page.locator('#lessonContent h2').textContent();
  await page.locator('[data-skill="0"]').click();
  await expect(page.getByRole('heading', { name: lessonTitle.trim(), exact: true })).toBeVisible();
  await expect(page.locator('#readingPassage')).toBeVisible();
  await page.locator('#moduleBack').click();
  await page.locator('#levelGrid .level').nth(1).click();
  await page.locator('#lessonList .lesson').nth(2).click();
  await page.locator('[data-skill="1"]').click();
  await expect(page.locator('#moduleListen')).toBeVisible();
  await expect(page.getByRole('heading', { name: new RegExp(lessonTitle.trim()) }).first()).toBeVisible();
  await page.locator('#moduleBack').click();
  await page.locator('#levelGrid .level').nth(1).click();
  await page.locator('#lessonList .lesson').nth(2).click();
  await page.locator('[data-skill="3"]').click();
  await expect(page.locator('#moduleContent [data-correct-answer]')).toBeVisible();
});

test('review contains only vocabulary from completed lessons and practice controls work', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('goldEnglishAcademyV2', JSON.stringify({
      version: 2, xp: 80, streak: 1, lastStudyDate: '', completed: ['L1-01'],
      daily: { date: '', done: false }, quest: { date: '', done: [] },
      gameStats: { wins: 0, correct: 0 }, review: [], notes: {},
      createdAt: new Date().toISOString()
    }));
  });
  await page.goto('/');
  await page.locator('[data-nav="review"]').click();
  await expect(page.locator('#reviewView')).toHaveClass(/active/);
  await expect(page.locator('#reviewContent [data-review-known]')).toHaveCount(5);
  await expect(page.locator('#reviewContent')).toContainText('Cấp 1 · Bài 1');
  await page.locator('#reviewContent [data-review-known="0"]').click();
  await expect(page.locator('#reviewContent')).toContainText('từ đến hạn ôn');
  await expect(page.locator('#reviewContent [data-review-again]')).toHaveCount(5);
  await page.locator('[data-nav="profile"]').click();
  await expect(page.locator('#badges')).toBeVisible();
  await page.locator('[data-nav="home"]').click();
  await page.locator('#featureGrid [data-module="2"]').click();
  await page.locator('[data-speak-prompt="2"]').click();
  await expect(page.locator('#speakingPromptStatus')).toContainText('Đề 3 đã chọn');
  await expect(page.locator('#missionSpeechStart')).toBeVisible();
  await page.locator('#moduleBack').click();
  await page.locator('#featureGrid [data-module="7"]').click();
  await page.locator('[data-writing-prompt="3"]').click();
  await expect(page.locator('#writingDraft')).toHaveValue(/Write your opinion/);
  await page.locator('#writingDraft').fill('I think learning English is useful because it connects people.');
  await page.locator('#saveWritingDraft').click();
  await expect(page.locator('#writingPromptStatus')).toContainText('Đã lưu bài viết');
  await page.locator('#moduleBack').click();
  await page.locator('#featureGrid [data-module="4"]').click();
  await page.locator('[data-bank-word="0"]').click();
  await expect(page.locator('#bankWordMeaning0')).not.toContainText('Chạm để xem nghĩa');
  await page.locator('#moduleBack').click();
  await page.locator('#featureGrid [data-module="3"]').click();
  const grammarCard = page.locator('#moduleContent [data-correct-answer]');
  const correct = await grammarCard.getAttribute('data-correct-answer');
  await grammarCard.locator('[data-grammar="' + correct + '"]').click();
  await expect(page.locator('#grammarFeedback')).toContainText('Correct');
});

test('all ten learning-zone cards open their own content without runtime errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  for (let i = 0; i < 10; i++) {
    await page.locator('#featureGrid [data-module="' + i + '"]').click();
    await expect(page.locator('#moduleView')).toHaveClass(/active/);
    await expect(page.locator('#moduleContent h2')).toContainText(['Reading Room','Listening Lab','Speaking Lab','Grammar Battle','Word Quest','Daily Mission','Smart Review','Homework Center','AI Teacher','Story Mode'][i]);
    await page.locator('#moduleBack').click();
    await expect(page.locator('#homeView')).toHaveClass(/active/);
  }
  expect(errors).toEqual([]);
});


test('English Runner action game opens with touch controls and canvas', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#featureGrid [data-game]').click();
  await page.locator('#moduleContent [data-action-game="runner"]').click();
  await expect(page.locator('#runnerCanvas')).toBeVisible();
  await expect(page.locator('#runnerLeft')).toBeVisible();
  await expect(page.locator('#runnerRight')).toBeVisible();
  await expect(page.locator('#runnerJump')).toBeVisible();
  await page.locator('#runnerJump').click();
  expect(errors).toEqual([]);
});


test('visual vocabulary arcade offers picture, listening, spelling, odd-one-out and memory games', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#featureGrid [data-game]').click();

  await page.locator('[data-visual="picture"]').click();
  await expect(page.locator('#visualGame')).toContainText('What is this?');
  await expect(page.locator('#visualGame [data-picture]')).toHaveCount(4);

  await page.locator('[data-visual="listenpic"]').click();
  await expect(page.locator('#playVisualWord')).toBeVisible();
  await expect(page.locator('#visualGame [data-picture]')).toHaveCount(4);

  await page.locator('[data-visual="spell"]').click();
  await expect(page.locator('#spellAnswer')).toBeVisible();
  await expect(page.locator('#checkSpelling')).toBeVisible();

  await page.locator('[data-visual="odd"]').click();
  await expect(page.locator('#visualGame [data-odd]')).toHaveCount(4);

  await page.locator('[data-visual="memory"]').click();
  await expect(page.locator('#visualGame [data-memory]')).toHaveCount(8);
  expect(errors).toEqual([]);
});


test('lesson vocabulary, reading and grammar have tap-to-hear pronunciation controls', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('[data-lesson="0"]').click();
  await expect(page.locator('#lessonContent .vocab [data-speak]')).toHaveCount(5);
  await expect(page.locator('#lessonContent [data-speak]').filter({ hasText: 'Nghe cả đoạn văn' })).toBeVisible();
  await expect(page.locator('#lessonContent [data-answer]').first()).toBeVisible();
  await expect(page.locator('#lessonContent [data-speak]').filter({ hasText: 'Nghe câu hỏi' })).toBeVisible();
  await expect(page.locator('#lessonContent [data-speak]').filter({ hasText: 'Nghe đáp án A' })).toBeVisible();
  await page.locator('[data-skill="4"]').click();
  await expect(page.locator('#moduleContent [data-speak]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('three-lesson checkpoint milestones unlock only after their lessons are completed', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('goldEnglishAcademyV2', JSON.stringify({
      version: 2, xp: 0, streak: 0, lastStudyDate: '',
      completed: ['L1-01','L1-02'], daily: { date: '', done: false },
      quest: { date: '', done: [] }, gameStats: { wins: 0, correct: 0 },
      review: [], notes: {}, createdAt: new Date().toISOString()
    }));
  });
  await page.goto('/');
  await page.locator('#levelGrid .level').first().click();
  await expect(page.locator('[data-open-checkpoint="3"]')).toBeDisabled();
  await expect(page.locator('[data-open-checkpoint="6"]')).toBeDisabled();
  await page.locator('[data-lesson="2"]').click();
  const answers = page.locator('#lessonContent [data-answer]');
  for (let i = 0; i < await answers.count(); i++) {
    await answers.nth(i).click();
    if (await page.locator('#quizFeedback').innerText().then(t => t.includes('Chính xác!'))) break;
  }
  await page.locator('#completeBtn').click();
  await page.locator('#backBtn').click();
  await page.locator('#levelGrid .level').first().click();
  await expect(page.locator('[data-open-checkpoint="3"]')).toBeEnabled();
  await expect(page.locator('[data-open-checkpoint="6"]')).toBeDisabled();
  await page.locator('[data-open-checkpoint="3"]').click();
  await expect(page.locator('#moduleContent h2')).toContainText('chặng 1');
});
