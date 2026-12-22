// "Try the demo": one click into a sample board, private to that visitor.
import { sleep } from '../lib/check.mjs';

export const name = 'demo';

export async function run({ stack, browser, check }) {
  const open = async (width = 1280) => {
    const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    return { page, errors };
  };
  const web = 'http://localhost:3000';
  const column = (page, label) => page.getByRole('region', { name: label });

  const { page, errors } = await open();
  await page.goto(web);
  await page.getByRole('button', { name: 'Try the demo' }).click();
  check('one click opens a board', await page.waitForURL(/\/boards\/\d+/, { timeout: 15000 }).then(() => true, () => false));
  await column(page, 'To Do').getByText('Write the launch announcement').waitFor({ timeout: 15000 });
  check('the board has sample cards in every column', (await column(page, 'In Progress').getByText('Draft the pricing page').count()) === 1 && (await column(page, 'Complete').getByText('Set up error monitoring').count()) === 1);
  await sleep(800);
  await page.screenshot({ path: '/home/claude/shots/collabo-demo-board.png' });

  await page.getByText('Write the launch announcement').click();
  await page.waitForURL(/\/tasks\/\d+/);
  check('a sample card opens with its checklist', await page.getByText('Outline the three main points').first().waitFor({ timeout: 10000 }).then(() => true, () => false) || (await page.locator('input[value="Outline the three main points"]').count()) > 0);
  await page.goBack();

  const second = await open(390);
  await second.page.goto(`${web}/login?demo=1`);
  check('the ?demo=1 link starts a demo by itself', await second.page.waitForURL(/\/boards\/\d+/, { timeout: 15000 }).then(() => true, () => false));
  check('a second visitor gets a different board', new URL(second.page.url()).pathname !== new URL(page.url()).pathname);
  await second.page.getByText('Write the launch announcement').first().waitFor({ timeout: 15000 });
  await sleep(800);
  await second.page.screenshot({ path: '/home/claude/shots/collabo-demo-phone.png' });

  const landing = await open(390);
  await landing.page.goto(web);
  await sleep(800);
  check('the landing page does not scroll sideways on a phone', await landing.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await landing.page.screenshot({ path: '/home/claude/shots/collabo-demo-landing.png' });
  await landing.page.goto(`${web}/login`);
  await sleep(1200);
  check('plain /login does not start a demo', landing.page.url().endsWith('/login'));

  check('no page errors', errors.length === 0 && second.errors.length === 0);
}
