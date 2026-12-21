import { test, expect, type WebSocketRoute } from '@playwright/test';

const indigo = 'rgb(59, 91, 219)';
const darkInput = 'rgb(36, 38, 42)';

test('queue controls, history and settings survive navigation and reload', async ({ page }) => {
  await page.route('**/api/kick?clip=*', (route) => {
    const id = new URL(route.request().url()).searchParams.get('clip');
    return route.fulfill({
      json: {
        data: {
          title: 'Example ' + id,
          channel: { username: 'Host' },
          category: { name: 'Just Chatting' },
          created_at: id === 'clip_B' ? '2025-07-17T15:00:00' : 'invalid',
          playback_url: 'https://clips.kick.com/test.mp4',
        },
      },
    });
  });
  let failPlayback!: () => void;
  const media = new Promise<void>((resolve) => {
    failPlayback = resolve;
  });
  await page.route('https://clips.kick.com/test.mp4', async (route) => {
    await media;
    await route.abort();
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Queue', exact: true }).click();
  const input = page.getByLabel('Clip or video link');
  async function add(value: string) {
    await input.fill(value);
    await input.press('Enter');
  }
  const options = page.getByRole('button', { name: 'Queue options' });
  await expect(page.locator('header')).toHaveCSS('background-color', 'rgb(17, 18, 20)');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(17, 18, 20)');
  await expect(page.locator('.add')).toHaveCSS('background-color', darkInput);
  await expect(options).toHaveText('0 clips');
  await add('https://kick.com/host/clips/clip_A');
  await expect(options).toHaveText('1 clip');
  await add('https://clkick.com/host/clips/clip_A');
  await expect(page.getByRole('alert')).toContainText('Already');
  await add('https://kick.com/host/clips/clip_B');
  await expect(options).toHaveText('2 clips');
  await options.click();
  await page.getByText('Queue limit').click();
  await page.getByRole('spinbutton').fill('2');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('2 of 2 used')).toBeVisible();
  await page.getByTitle('Example clip_B', { exact: true }).click();
  await expect(options).toHaveText('1 clip');
  await expect(page.getByText('2 of 2 used')).toBeVisible();
  const date = page.locator('.now time');
  await expect(date).toHaveText('July 17, 2025');
  const dateColor = await date.evaluate((el) => getComputedStyle(el).color);
  await date.hover();
  await expect(date).toHaveCSS('color', dateColor);
  await expect(date).toHaveAttribute('title', '7/17/2025');
  const player = page.locator('.video-js');
  const controls = player.locator('.vjs-control-bar');
  await expect(controls.locator('.vjs-play-control')).toBeVisible();
  await expect(player.locator('.vjs-big-play-button')).toHaveCount(0);
  expect(await player.boundingBox()).toEqual(await page.locator('.player').boundingBox());
  await expect(controls).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.5)');
  await expect(controls).toHaveCSS('transition-duration', '0.3s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(controls).toHaveCSS('transition-duration', '0s');
  await page.getByRole('switch', { name: 'Autoplay' }).check();
  await player.locator('video').dispatchEvent('ended');
  const nextClip = page.locator('.up-next');
  await expect(nextClip).toContainText('Example clip_A');
  await nextClip.hover();
  await expect(controls).toBeHidden();
  await expect(nextClip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(nextClip).toHaveCSS('border-style', 'none');
  await page.getByRole('button', { name: 'Cancel autoplay' }).click();
  await expect(nextClip).toHaveCount(0);
  await expect(controls).toBeVisible();
  failPlayback();
  await expect(page.getByText('Couldn’t load this clip')).toBeVisible();
  await expect(controls).toHaveCount(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('.now')).toContainText('Example clip_A');
  await expect(date).toHaveCount(0);
  await page.getByRole('button', { name: 'Previous' }).click();
  await expect(page.locator('.now')).toContainText('Example clip_B');
  await page.getByTitle('Settings', { exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Queue', exact: true }).click();
  await dialog.getByRole('combobox', { name: 'Layout' }).click();
  await page.getByRole('option', { name: 'Spotlight' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByTitle('Light mode').click();
  await page.reload();
  await expect(page.locator('.spotlight .now')).toContainText('Example clip_B');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(date).toBeInViewport();
  await expect(options).toHaveText('1 clip');
  const metadata = page.locator('.clip-meta > *');
  expect(
    await metadata.evaluateAll((items) => items.every((el) => el.scrollWidth <= el.clientWidth)),
  ).toBe(true);
  await options.press('Enter');
  await expect(page.getByRole('menu')).toContainText('1 watched');
  await page.getByRole('menuitem', { name: 'Clear queue' }).click();
  await expect(options).toHaveText('0 clips');
  await expect(page.getByText('0 of 2 used')).toBeVisible();
  await page.getByRole('link', { name: 'History' }).click();
  const removeHistory = page.getByRole('button', {
    name: 'Remove Example clip_B from history',
  });
  await removeHistory.hover();
  await expect(removeHistory).toHaveCSS('color', 'rgb(255, 255, 255)');
  await removeHistory.click();
  await expect(page.getByText('No clips watched yet')).toBeVisible();
});

test('link errors clear two seconds after the last failed submission or on edit', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/queue');
  const link = page.getByLabel('Clip or video link');
  const error = page.getByRole('alert');
  await link.fill('invalid');
  await link.press('Enter');
  await expect(error).toBeVisible();
  await expect(error).toHaveCSS('color', 'rgb(255, 0, 51)');
  await expect(page.locator('.add')).toHaveCSS('border-color', 'rgb(255, 0, 51)');
  await expect(link).toHaveAttribute('aria-invalid', 'true');
  await page.clock.fastForward(1200);
  await link.press('Enter');
  await page.clock.fastForward(1000);
  await expect(error).toBeVisible();
  await page.clock.fastForward(1000);
  await expect(error).toHaveCount(0);
  await expect(link).toHaveAttribute('aria-invalid', 'false');
  await expect(link).toHaveValue('invalid');
  await link.press('Enter');
  await expect(error).toBeVisible();
  await link.fill('editing');
  await expect(error).toHaveCount(0);
});

test('keyboard and narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/queue');
  await page.getByTitle('Settings', { exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const tabBoxes = await dialog
    .locator('.settings-nav button')
    .evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect()));
  expect(tabBoxes).toHaveLength(3);
  expect(tabBoxes[0]!.right).toBeLessThanOrEqual(tabBoxes[1]!.left);
  expect(tabBoxes[1]!.right).toBeLessThanOrEqual(tabBoxes[2]!.left);
  expect(Math.abs(tabBoxes[0]!.width - tabBoxes[1]!.width)).toBeLessThan(2);
  const channel = dialog.getByLabel('Channel name');
  await expect(dialog.getByRole('button', { name: 'Add', exact: true })).toHaveCSS(
    'background-color',
    indigo,
  );
  await channel.fill('long_channel_name_for_qa');
  await channel.press('Enter');
  const name = await dialog.locator('.channel-name').boundingBox();
  const remove = await dialog.getByRole('button', { name: /Remove long_channel/ }).boundingBox();
  expect(name!.x + name!.width).toBeLessThanOrEqual(remove!.x);
  await dialog.getByRole('button', { name: 'Queue', exact: true }).click();
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('chat keeps running without a status strip while settings are edited', async ({ page }) => {
  const rooms: WebSocketRoute[] = [];
  await page.routeWebSocket(/irc-ws\.chat\.twitch\.tv/, (socket) => {
    socket.onMessage((text) => {
      if (text !== 'JOIN #host') return;
      rooms.push(socket);
      socket.send(':tmi.twitch.tv ROOMSTATE #host\r\n');
    });
  });
  await page.goto('/queue');
  const settings = page.getByTitle('Settings', { exact: true });
  const save = page.getByRole('button', { name: 'Save' });
  const dialog = page.getByRole('dialog');
  const queueTop = await page
    .locator('.workspace')
    .evaluate((el) => el.getBoundingClientRect().top);
  const connectChat = page.getByRole('button', { name: 'Connect chat' });
  await connectChat.click();
  await page.getByLabel('Channel name').fill('host');
  await page.getByLabel('Channel name').press('Enter');
  await expect(dialog.getByText('Save to connect')).toBeVisible();
  await save.click();
  const connected = page.getByText('Connected to Twitch · host');
  await expect(connected).toBeVisible();
  await expect(connectChat).toHaveCount(0);
  expect(await page.locator('.workspace').evaluate((el) => el.getBoundingClientRect().top)).toBe(
    queueTop,
  );
  await settings.click();
  const channel = dialog.getByRole('listitem', { name: 'Twitch · host' });
  await expect(channel).toBeVisible();
  await expect(channel.getByRole('status')).toHaveCount(0);
  await expect(connected).toBeHidden();
  await page.getByLabel('Chat command prefix').fill('!test');
  rooms[0]!.send('@id=1;mod=1 :host!a PRIVMSG #host :!queuelimit 5\r\n');
  await dialog.getByRole('button', { name: 'Queue', exact: true }).click();
  await expect(dialog.getByRole('spinbutton')).toHaveValue('5');
  await save.click();
  await expect(page.getByText('0 of 5 used')).toBeVisible();
  rooms[0]!.send('@id=2;mod=1 :host!a PRIVMSG #host :!testopen\r\n');
  const open = page.getByRole('button', { name: 'Open', exact: true });
  const closed = page.getByRole('button', { name: 'Closed' });
  await expect(open).toHaveAttribute('aria-pressed', 'true');
  await expect(open).toHaveCSS('background-color', indigo);
  await closed.press('Space');
  await expect(closed).toHaveAttribute('aria-pressed', 'true');
  await expect(closed).toHaveCSS('background-color', 'rgb(44, 46, 51)');
  await open.click();
  await expect(open).toHaveAttribute('aria-pressed', 'true');
  expect(rooms).toHaveLength(1);
  await settings.click();
  await rooms[0]!.close();
  await dialog.getByRole('button', { name: 'Retry' }).click();
  await expect(channel.getByRole('status')).toHaveCount(0);
  expect(rooms).toHaveLength(2);
  const remove = channel.getByRole('button', { name: 'Remove host (Twitch)' });
  await expect(remove).toHaveText('Remove');
  await expect(remove).toHaveCSS('color', 'rgb(255, 255, 255)');
  await remove.press('Enter');
  await expect(channel).toHaveCount(0);
  await save.click();
  await expect(connected).toHaveCount(0);
  await expect(connectChat).toBeVisible();
});

test('settings and toast motion respect reduced motion and dismissal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const settings = page.getByTitle('Settings', { exact: true });
  const save = page.getByRole('button', { name: 'Save' });
  await settings.click();
  await expect(page.getByRole('dialog')).toHaveCSS('animation-name', 'none');
  await save.click();
  const toast = page.getByText('Settings saved');
  await expect(toast).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(toast).toHaveCount(0);
  await settings.click();
  await save.click();
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCount(0, { timeout: 6500 });
});

test('accent previews stay local until saved and survive theme changes and reload', async ({
  page,
}) => {
  await page.goto('/queue');
  const settings = page.getByTitle('Settings', { exact: true });
  const add = page.locator('.add button');
  const dialog = page.getByRole('dialog');
  const save = dialog.getByRole('button', { name: 'Save' });
  const custom = page.getByLabel('Custom accent color');
  const purple = 'rgb(145, 70, 255)';
  await expect(add).toHaveCSS('background-color', indigo);
  await settings.click();
  await expect(page.getByRole('radio', { name: 'Indigo' })).toBeChecked();
  await expect(dialog.getByRole('button', { name: 'General' })).toHaveCSS(
    'color',
    'rgb(116, 143, 252)',
  );
  await page.getByRole('radio', { name: 'Teal' }).check();
  await expect(save).toHaveCSS('background-color', 'rgb(19, 191, 166)');
  await expect(add).toHaveCSS('background-color', indigo);
  await page.keyboard.press('Escape');
  await settings.click();
  await expect(custom).toHaveValue('#3b5bdb');
  await custom.fill('#ffcc00');
  await expect(save).toHaveCSS('color', 'rgb(0, 0, 0)');
  await save.click();
  await expect(add).toHaveCSS('background-color', 'rgb(255, 204, 0)');
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', /%23ffcc00/i);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', /%2353fc18/i);
  const selected = page.getByRole('button', { name: 'Open', exact: true });
  await expect(selected).toHaveCSS('background-color', 'rgb(255, 204, 0)');
  await expect(selected).toHaveCSS('color', 'rgb(0, 0, 0)');
  await page.getByTitle('Light mode').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(add).toHaveCSS('background-color', 'rgb(255, 204, 0)');
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', /%23ffcc00/i);
  await settings.click();
  await expect(custom).toHaveValue('#ffcc00');
  await page.getByRole('radio', { name: 'Twitch purple' }).check();
  await save.click();
  await expect(add).toHaveCSS('background-color', purple);
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', /%239146ff/i);
});

test('settings use a single focus border and keyboard-accessible select menus', async ({
  page,
}) => {
  await page.goto('/queue');
  const settings = page.getByTitle('Settings', { exact: true });
  await settings.click();
  const dialog = page.getByRole('dialog');
  const prefix = dialog.getByLabel('Chat command prefix');
  await expect(prefix).toHaveCSS('background-color', darkInput);
  await expect(prefix).toHaveCSS('border-color', 'rgb(42, 44, 49)');
  await prefix.hover();
  await expect(prefix).toHaveCSS('border-color', 'rgb(66, 69, 76)');
  await prefix.focus();
  await prefix.hover();
  await expect(prefix).toHaveCSS('outline-style', 'none');
  await expect(prefix).toHaveCSS('box-shadow', 'none');
  await expect(prefix).toHaveCSS('border-color', 'rgb(116, 143, 252)');
  const platform = dialog.getByRole('combobox', { name: 'Chat platform' });
  await platform.press('Enter');
  await expect(page.getByRole('option', { name: 'Twitch' })).toBeVisible();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(platform).toHaveText('Kick');
  await platform.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(platform).toBeFocused();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Queue', exact: true }).click();
  const icons = dialog.getByRole('combobox', { name: 'Platform icons' });
  const providers = dialog.locator('.providers');
  await expect(providers.locator('.twitch').first()).toHaveCSS('color', 'rgb(145, 70, 255)');
  await expect(providers.locator('.kick').first()).toHaveCSS('color', 'rgb(83, 252, 24)');
  await expect(providers.locator('.youtube')).toHaveCSS('color', 'rgb(255, 0, 51)');
  await expect(providers.locator('.streamable')).toHaveCSS('color', 'rgb(15, 144, 250)');
  await icons.click();
  await page.getByRole('option', { name: 'Off' }).click();
  await expect(providers.locator('svg:not(.lucide)')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'General' }).click();
  await expect(platform.locator('.twitch')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Queue', exact: true }).click();
  await icons.click();
  await page.getByRole('option', { name: 'Grayscale' }).click();
  await expect(providers.locator('.grayscale')).toHaveCount(4);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  await settings.click();
  await dialog.getByRole('button', { name: 'Queue', exact: true }).click();
  await expect(dialog.getByRole('combobox', { name: 'Platform icons' })).toHaveText('Grayscale');
});

test('provider switches are independent, validated, and only persist on save', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/queue');
  async function openProviders() {
    await page.getByTitle('Settings', { exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Queue', exact: true }).click();
  }
  await openProviders();
  const group = page.getByRole('group', { name: 'Allowed sites' });
  const save = page.getByRole('button', { name: 'Save' });
  const clips = group.getByRole('switch', { name: 'Twitch Clips' });
  const vods = group.getByRole('switch', { name: 'Twitch VODs' });
  await expect(group.getByRole('switch')).toHaveCount(6);
  await clips.press('Space');
  await expect(clips).not.toBeChecked();
  await expect(vods).toBeChecked();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await openProviders();
  await expect(clips).toBeChecked();
  for (const input of await group.getByRole('switch').all()) await input.uncheck();
  await expect(group.getByRole('alert')).toBeVisible();
  await expect(save).toBeDisabled();
  await vods.check();
  await save.click();
  await page.reload();
  await openProviders();
  await expect(vods).toBeChecked();
  await expect(group.getByRole('switch', { checked: true })).toHaveCount(1);
});

test('the player stays proportional on wide and short screens', async ({ page }) => {
  await page.goto('/queue');
  await expect(page.locator('.player')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  for (const [width, height, playerWidth] of [
    [1920, 1080, 1491],
    [1920, 911, 1349],
    [1906, 911, 1349],
    [1280, 720, 879],
    [1024, 768, 614],
    [360, 740, 332],
  ] as const) {
    await page.setViewportSize({ width, height });
    const frame = await page.locator('.player').boundingBox();
    expect(frame).not.toBeNull();
    if (width > 960) {
      expect(frame!.x).toBe(16);
      const queue = await page.locator('.panel').boundingBox();
      expect(queue!.x - frame!.x - frame!.width).toBeCloseTo(16);
    }
    expect(Math.round(frame!.width)).toBe(playerWidth);
    expect(Math.abs(frame!.width - (frame!.height * 16) / 9)).toBeLessThan(1);
    const controls = await page.locator('.controls').boundingBox();
    expect(controls!.y + controls!.height).toBeLessThanOrEqual(height);
  }
});

test('moderation tab manages blocked users and watch history clearing', async ({ page }) => {
  let socket!: WebSocketRoute;
  await page.routeWebSocket(/irc-ws\.chat\.twitch\.tv/, (ws) => {
    ws.onMessage((text) => {
      if (text !== 'JOIN #host') return;
      socket = ws;
      ws.send(':tmi.twitch.tv ROOMSTATE #host\r\n');
    });
  });

  await page.route('**/api/kick?clip=*', (route) =>
    route.fulfill({
      json: {
        data: {
          title: 'Moderated Clip',
          channel: { username: 'Host' },
          playback_url: 'https://clips.kick.com/test.mp4',
        },
      },
    }),
  );
  await page.route('https://clips.kick.com/test.mp4', (route) => route.abort());

  await page.goto('/queue');
  const settings = page.getByTitle('Settings', { exact: true });
  const dialog = page.getByRole('dialog');

  // Connect Twitch chat and open submissions
  await settings.click();
  await dialog.getByLabel('Channel name').fill('host');
  await dialog.getByLabel('Channel name').press('Enter');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Connected to Twitch · host')).toBeVisible();
  await page.getByRole('button', { name: 'Open', exact: true }).click();

  // Add a blocked user with extra whitespace and @ prefix via Settings -> Moderation
  await settings.click();
  await dialog.getByRole('button', { name: 'Moderation', exact: true }).click();
  const blocked = dialog.getByLabel('Blocked users');
  await blocked.fill('  @TrollUser  \n\ntrolluser\n');
  await dialog.getByRole('button', { name: 'Save' }).click();

  // Reopen Moderation and confirm blocked users list was trimmed and deduplicated
  await settings.click();
  await dialog.getByRole('button', { name: 'Moderation', exact: true }).click();
  await expect(blocked).toHaveValue('TrollUser');
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  // Blocked user's link is ignored; normal viewer's link is queued
  socket.send(
    '@display-name=TrollUser;id=m1 :trolluser!a PRIVMSG #host :https://kick.com/host/clips/clip_BLOCKED\r\n',
  );
  socket.send(
    '@display-name=GoodViewer;id=m2 :goodviewer!a PRIVMSG #host :https://kick.com/host/clips/clip_OK\r\n',
  );
  const options = page.getByRole('button', { name: 'Queue options' });
  await expect(options).toHaveText('1 clip');
  await expect(page.getByTitle('Moderated Clip', { exact: true })).toBeVisible();

  // Play the clip so it enters History, then test Clear history + Undo + Save in Moderation
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await settings.click();
  await dialog.getByRole('button', { name: 'Moderation', exact: true }).click();
  await expect(dialog.getByText(/1 clip in history/)).toBeVisible();

  const clearBtn = dialog.getByRole('button', { name: 'Clear history' });
  await expect(clearBtn).toHaveCSS('color', 'rgb(255, 255, 255)');
  await clearBtn.click();
  await expect(dialog.getByText('Saving will clear history.')).toBeVisible();

  // Undo restores the Clear history button
  await dialog.getByRole('button', { name: 'Undo' }).click();
  await expect(dialog.getByText('Saving will clear history.')).toHaveCount(0);

  // Confirm Clear history + Save clears History and lets the clip be re-queued
  await dialog.getByRole('button', { name: 'Clear history' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Settings saved and history cleared')).toBeVisible();

  await page.getByRole('link', { name: 'History' }).click();
  await expect(page.getByText('No clips watched yet')).toBeVisible();
});

test('twitch clips use the official Twitch embed player and autoplay after duration', async ({
  page,
}) => {
  await page.route('https://gql.twitch.tv/gql', (route) => {
    const body = JSON.parse(route.request().postData() ?? '{}');
    const id = body?.variables?.id;
    return route.fulfill({
      json: {
        data: {
          clip: {
            title: 'Twitch ' + id,
            durationSeconds: 1,
            broadcaster: { displayName: 'Host' },
            game: { name: 'Just Chatting' },
          },
        },
      },
    });
  });

  await page.route('https://clips.twitch.tv/embed*', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }),
  );

  await page.goto('/queue');
  const link = page.getByLabel('Clip or video link');
  await link.fill('https://clips.twitch.tv/FirstClip');
  await link.press('Enter');
  await link.fill('https://clips.twitch.tv/SecondClip');
  await link.press('Enter');

  await page.getByRole('switch', { name: 'Autoplay' }).check();
  await page.getByRole('button', { name: 'Start watching' }).click();

  const frame = page.locator('.player iframe');
  await expect(frame).toHaveAttribute(
    'src',
    /https:\/\/clips\.twitch\.tv\/embed\?clip=FirstClip&autoplay=true&muted=false&parent=localhost/,
  );

  // Autoplay countdown should appear after the clip duration + startup buffer
  await expect(page.locator('.up-next')).toContainText('Twitch SecondClip', { timeout: 5000 });
});

test('queue scrollbar appears when hovering the queue clips and hides when leaving', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.route('**/api/kick?clip=*', (route) => {
    const id = new URL(route.request().url()).searchParams.get('clip');
    return route.fulfill({
      json: {
        data: {
          title: 'Clip ' + id,
          channel: { username: 'Host' },
          playback_url: 'https://clips.kick.com/test.mp4',
        },
      },
    });
  });

  await page.goto('/queue');
  const link = page.getByLabel('Clip or video link');

  for (let i = 1; i <= 8; i++) {
    await link.fill(`https://kick.com/host/clips/clip_${i}`);
    await link.press('Enter');
  }

  const scrollbar = page.locator('.queue-scrollbar');
  await expect(scrollbar).toBeAttached();

  // Move pointer away from the queue panel (over the player)
  await page.locator('.player').hover();
  await expect(scrollbar).toHaveCSS('opacity', '0');

  // Hover directly over a clip item (not the scrollbar track)
  await page.getByTitle('Clip clip_1', { exact: true }).hover();
  await expect(scrollbar).toHaveAttribute('data-hovering', '');
  await expect(scrollbar).toHaveCSS('opacity', '1');

  // Leaving the queue hides the scrollbar again
  await page.locator('.player').hover();
  await expect(scrollbar).toHaveCSS('opacity', '0');
});
