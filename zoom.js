// Match Electron's View menu so a zoom-in undoes one zoom-out.
const ZOOM_STEP = 0.5;

function installZoomControls(contents) {
  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !input.control || input.alt || input.meta || input.isComposing) return;

    // The resulting character covers both the main keyboard and the number pad.
    switch (input.key) {
      case '+':
      case '=':
        contents.zoomLevel += ZOOM_STEP;
        break;
      case '-':
        contents.zoomLevel -= ZOOM_STEP;
        break;
      case '0':
        contents.zoomLevel = 0;
        break;
      default:
        return;
    }
    // Don't let the page or the default menu handle the same shortcut again.
    event.preventDefault();
  });

  contents.on('zoom-changed', (_event, direction) => {
    contents.zoomLevel += direction === 'in' ? ZOOM_STEP : -ZOOM_STEP;
  });
}

module.exports = { installZoomControls };
