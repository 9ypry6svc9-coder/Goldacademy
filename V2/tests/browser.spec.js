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
    await expect(page.locator('#xpStat')).toHaveText('50');
    await expect(page.locator('#doneStat')).toHaveText('1/96');

    await page.locator('#warmup').fill('I am learning English every day.');
    await page.locator('#writing').fill('My name is Alex.');
    await page.locator('#reflection').fill('I learned new words.');
    await page.locator('#saveNotes').click();
    await expect(page.locator('#lessonMessage')).toContainText('Đã lưu ghi chú');

    await page.reload();
    await expect(page.locator('#xpStat')).toHaveText('50');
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
    expect(download.suggestedFilename()).toMatch(/^gold-academy-v2-backup-.*\\.json$/);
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
    await page.locator('[data-story="1"]').click();
    await expect(page.locator('#storyFeedback')).toContainText('Correct');
    await page.locator('#moduleBack').click();
    await page.locator('#featureGrid [data-module="3"]').click();
    await page.locator('[data-grammar="1"]').click();
    await expect(page.locator('#grammarFeedback')).toContainText('Correct');
  });
});
