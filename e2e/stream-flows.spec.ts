import { expect, test, type Page } from '@playwright/test';

const address = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
const passphrase = 'Test SDF Network ; September 2015';
const stream = {
  stream_id: '1', title: 'Indexer maintenance', token: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  sender: address, recipient: 'GBR3…9DA', deposit: '2592000000', withdrawn: '0', rate_per_second: '1000',
  start_time: '1796600000', cliff_time: '0', stop_time: '1799192000', status: 'Active', updated_at: '2026-12-07',
};

async function fixture(page: Page, network = passphrase) {
  await page.addInitScript(({ address, network }) => {
    Object.assign(window, { freighter: true });
    window.addEventListener('message', event => {
      const request = event.data;
      if (event.source !== window || request?.source !== 'FREIGHTER_EXTERNAL_MSG_REQUEST') return;
      window.postMessage({
        source: 'FREIGHTER_EXTERNAL_MSG_RESPONSE', messagedId: request.messageId,
        publicKey: address, isConnected: true, networkDetails: { networkPassphrase: network, network: 'TESTNET' },
      }, window.location.origin);
    });
  }, { address, network });
  await page.route('**/api/v1/streams/**', route => {
    const path = new URL(route.request().url()).pathname;
    const json = path.endsWith('/events') ? [] : path.endsWith('/1') ? stream
      : path.includes('/sender/') ? [stream] : path.includes('/stats/') ? { activeOutgoing: 1, receivingCount: 0 } : [];
    return route.fulfill({ json });
  });
}

test('a funded create form shows the exact schedule and rejects fractional base units', async ({ page }) => {
  await fixture(page);
  await page.goto('/streams/create');
  const deposit = page.getByLabel(/Total Deposit/);
  await deposit.fill('259.2');
  await expect(page.getByText('2592000', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Start Contributor Stream/i })).toBeEnabled();
  await deposit.fill('0.00000001');
  await expect(page.getByRole('alert').filter({ hasText: '7 decimal places' })).toBeVisible();
});

test('stream detail restores focus when the top-up dialog closes', async ({ page }) => {
  await fixture(page);
  await page.goto('/streams/1');
  const topUp = page.getByRole('button', { name: /top up/i });
  await topUp.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(topUp).toBeFocused();
});

test('network mismatch and disconnect propagate to the dashboard', async ({ page }) => {
  await fixture(page, 'Public Global Stellar Network ; September 2015');
  await page.goto('/dashboard');
  await expect(page.getByRole('alert').filter({ hasText: 'Switch Freighter' })).toBeVisible();
  await page.getByText('GAAA…AWHF', { exact: true }).first().click();
  await page.getByRole('button', { name: 'Disconnect', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Connect your Stellar wallet' })).toBeVisible();
});
