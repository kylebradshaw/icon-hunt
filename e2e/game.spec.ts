import { expect, Page, test } from '@playwright/test';

/**
 * End-to-end coverage of the real game: menu → HIT → MISS → LEVEL UP → I'm done!
 *
 * Boards are random, so instead of seeding the RNG these tests read the DOM:
 * each cell carries its winning key in `data-target` (empty for a decoy/filler)
 * and each target card carries its key in `data-key`, so a guaranteed match (or a
 * guaranteed miss) can always be found.
 */

type Mode = 'easy' | 'go' | 'wild';

async function startGame(page: Page, mode: Mode): Promise<void> {
  await page.goto('/');
  await page.locator(`button[data-mode="${mode}"]`).click();
  await page.getByRole('button', { name: "Let's play!" }).click();
  await expect(page.getByTestId('board')).toBeVisible();
}

/** A guaranteed-matching cell for the first active target. */
function matchingCells(page: Page) {
  return page.locator('.target[data-key]').first().getAttribute('data-key');
}

test('menu starts a game; Easy is a no-clock (∞) mode', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('overlay')).toBeVisible();
  await expect(page.locator('button[data-mode="easy"]')).toBeVisible();

  await page.locator('button[data-mode="easy"]').click();
  await page.getByRole('button', { name: "Let's play!" }).click();

  // overlay (the inner card) is removed once the game view is active
  await expect(page.getByTestId('overlay')).toHaveCount(0);
  await expect(page.getByTestId('board')).toBeVisible();
  await expect(page.getByTestId('time')).toHaveText('∞');
});

test('a matching tile is a HIT: it is marked found, score and streak climb', async ({ page }) => {
  await startGame(page, 'easy');

  const key = await matchingCells(page);
  const cells = page.locator(`.cell[data-target="${key}"]`);

  await cells.nth(0).click();
  await expect(cells.nth(0)).toHaveClass(/found/);
  await expect(page.getByTestId('streak')).toHaveText('×1');

  await cells.nth(1).click();
  await expect(page.getByTestId('streak')).toHaveText('×2');
  await expect(page.getByTestId('score')).toHaveText('30'); // 10 + 20
});

test('a non-matching tile is a MISS: the streak resets', async ({ page }) => {
  await startGame(page, 'easy');

  const key = await matchingCells(page);
  const matches = page.locator(`.cell[data-target="${key}"]`);
  await matches.nth(0).click();
  await matches.nth(1).click();
  await expect(page.getByTestId('streak')).toHaveText('×2');

  // a decoy/filler carries an empty data-target — guaranteed miss
  await page.locator('.cell[data-target=""]').first().click();
  await expect(page.getByTestId('streak')).toHaveText('×1'); // combo reset to 0 → "×1"
});

test('clearing a level advances to the next one on a fresh board', async ({ page }) => {
  await startGame(page, 'easy');

  const level = page.getByTestId('level');
  await expect(level).toHaveText('1');

  // Tap live target cells until the level ticks over to 2 — i.e. enough groups were
  // cleared to finish level 1 and a fresh, gently-harder board was built. The live
  // set grows and shrinks as the queue promotes groups, and zoneless CD applies
  // `.found`/`data-target` a tick after each tap, so an *empty* query mid-run means
  // "let the DOM catch up", not "level over".
  const live = page.locator('.cell[data-target]:not([data-target=""]):not(.found)');
  await expect(live.first()).toBeVisible();

  for (let i = 0; i < 400; i++) {
    if ((await level.textContent())?.trim() === '2') break;
    if ((await live.count()) === 0) {
      await page.waitForTimeout(20); // CD catching up between a clear and a promotion
      continue;
    }
    await live.first().click();
    await page.waitForTimeout(15); // let zoneless CD apply `.found` before re-querying
  }

  await expect(level).toHaveText('2');
  // Zen never ends on its own — the run keeps going, no end card interrupts it.
  await expect(page.getByTestId('overlay')).toHaveCount(0);
  await expect(page.getByTestId('board')).toBeVisible();
});

test('"I\'m done!" ends the run at the end card (how zen runs finish)', async ({ page }) => {
  await startGame(page, 'easy');

  await page.getByTestId('finish').click();
  await expect(page.getByTestId('overlay')).toBeVisible();
  await expect(page.locator('.card h2')).toHaveText('ALL DONE!');
  await expect(page.getByTestId('end-level')).toHaveText('Level 1');

  // "Play again" restarts the same mode straight away…
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByTestId('board')).toBeVisible();
  await expect(page.getByTestId('time')).toHaveText('∞');

  // …and "Change game" from the end card reaches the mode menu.
  await page.getByTestId('finish').click();
  await page.getByRole('button', { name: 'Change game' }).click();
  await expect(page.locator('button[data-mode="easy"]')).toBeVisible();
});
