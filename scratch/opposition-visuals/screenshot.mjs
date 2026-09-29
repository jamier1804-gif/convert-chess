import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

await page.goto('http://localhost:5173/courses/opposition-key-squares/walk-to-the-key-square-direct/learn', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.screenshot({ path: '/Users/999jammy/convert-chess/scratch/opposition-visuals/screenshot.png', fullPage: true });

console.log('console errors:', errors);
await browser.close();
