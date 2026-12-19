const assert = require('node:assert/strict');
const { once } = require('node:events');
const { installZoomControls } = require('../zoom');

// Reuse the rendering test's hidden window and disposable profile.
async function testMemoZoom(contents) {
  installZoomControls(contents);
  await contents.loadURL('data:text/html,<body style="height:300vh"><input autofocus>');

  function press(keyCode, modifiers = ['control'], handled = true) {
    let prevented;
    contents.once('before-input-event', (event) => { prevented = event.defaultPrevented; });
    for (const type of ['keyDown', 'keyUp']) {
      contents.sendInputEvent({ type, keyCode, modifiers });
    }
    assert.equal(prevented, handled, `shortcut handling for ${[...modifiers, keyCode].join('+')}`);
  }

  press('-');
  assert.equal(contents.zoomLevel, -0.5, 'Ctrl+- zooms out once');
  press('=', ['control', 'shift']);
  assert.equal(contents.zoomFactor, 1, 'Ctrl+Shift+= restores the previous size');
  press('-');
  press('=');
  assert.equal(contents.zoomFactor, 1, 'Ctrl+= zooms in without Shift');
  press('numadd');
  assert.equal(contents.zoomLevel, 0.5, 'Ctrl+NumpadAdd zooms in');
  press('0');
  assert.equal(contents.zoomFactor, 1, 'Ctrl+0 resets zoom');
  for (let i = 0; i < 4; i++) press('numsub');
  assert.equal(contents.zoomLevel, -2, 'Ctrl+NumpadSubtract zooms out repeatedly');
  press('num0');
  assert.equal(contents.zoomFactor, 1, 'Ctrl+Numpad0 resets zoom');
  press('=', ['shift'], false);
  press('=', ['control', 'alt'], false);
  press('c', ['control'], false);
  assert.equal(contents.zoomFactor, 1, 'typing and AltGr leave zoom alone');

  async function wheel(sign) {
    const changed = once(contents, 'zoom-changed');
    // Electron synthesizes both the start and end of the scroll gesture.
    contents.sendInputEvent({ type: 'mouseWheel', x: 80, y: 80, modifiers: ['control'],
      deltaX: 0, deltaY: sign * 60, wheelTicksY: sign * 0.5 });
    await changed;
  }
  await wheel(-1);
  assert.equal(contents.zoomLevel, -0.5, 'Ctrl+wheel down zooms out');
  await wheel(1);
  assert.equal(contents.zoomFactor, 1, 'Ctrl+wheel up restores the previous size');

  // Flush layout after zooming before sending an ordinary wheel event.
  assert.ok(await contents.executeJavaScript('document.body.scrollHeight > innerHeight'), 'page is scrollable');
  await contents.executeJavaScript(`
    window.scrolled = new Promise(resolve => {
      window.addEventListener('scroll', () => resolve(window.scrollY), { once: true });
    });
    void 0;
  `);
  contents.sendInputEvent({ type: 'mouseWheel', x: 80, y: 80, deltaX: 0, deltaY: -120, wheelTicksY: -1 });
  assert.ok(await contents.executeJavaScript('window.scrolled') > 0, 'plain wheel scrolls');
  assert.equal(contents.zoomFactor, 1, 'plain wheel leaves zoom alone');

  console.log('PASS: memo zoom shortcuts, reset and Ctrl+wheel');
}

module.exports = { testMemoZoom };
