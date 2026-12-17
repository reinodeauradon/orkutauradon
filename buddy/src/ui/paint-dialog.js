import { t } from '../domain/i18n.js';

const element = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

const MAX_UNDO = 30;
const DEFAULT_COLOR = '#e53935';

// Opens the system file picker. Resolves with the chosen File, or null if cancelled.
export function pickImage() {
  return new Promise(resolve => {
    // Some browsers only open the picker for an input that is part of the page.
    const input = element('input', { type: 'file', accept: 'image/*', hidden: true });
    document.body.append(input);
    const finish = file => {
      input.remove();
      resolve(file);
    };
    input.addEventListener('change', () => finish(input.files[0] ?? null));
    input.addEventListener('cancel', () => finish(null));
    input.click();
  });
}

export function loadPicture(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('not an image'));
    };
    image.src = url;
  });
}

// Fills the garment's texture area: the picture covering it, a white canvas, or (for
// previews) grey with the garment's white shape on top.
function drawBase(g, width, height, picture, guide) {
  if (picture) {
    const scale = Math.max(width / picture.width, height / picture.height);
    const w = picture.width * scale;
    const h = picture.height * scale;
    g.drawImage(picture, (width - w) / 2, (height - h) / 2, w, h);
  } else if (guide) {
    g.fillStyle = '#d9d9d9';
    g.fillRect(0, 0, width, height);
    g.drawImage(guide, 0, 0);
  } else {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, width, height);
  }
}

/**
 * dialog: an empty <dialog>. Returns open({ width, height, guide, picture }), which shows
 * the editor and resolves with a canvas holding the finished print, or null if cancelled.
 * guide is the garment's white shape (drawn over grey); picture is an image to start from.
 */
export function setupPaintDialog(dialog) {
  let finish = null;
  dialog.addEventListener('close', () => {
    finish?.(null);
    finish = null;
  });

  return ({ width, height, guide = null, picture = null }) => new Promise(resolve => {
    finish = resolve;
    const ink = makeCanvas(width, height);
    const inkContext = ink.getContext('2d');
    const view = element('canvas', { width, height, className: 'paint-view' });
    view.style.aspectRatio = `${width} / ${height}`;
    const viewContext = view.getContext('2d');
    const history = [];
    let color = DEFAULT_COLOR;
    let brush = 6;
    let eraser = false;
    let last = null;

    const render = () => {
      viewContext.clearRect(0, 0, width, height);
      drawBase(viewContext, width, height, picture, guide);
      viewContext.drawImage(ink, 0, 0);
    };
    const remember = () => {
      history.push(inkContext.getImageData(0, 0, width, height));
      if (history.length > MAX_UNDO) history.shift();
    };
    const stroke = (a, b) => {
      inkContext.save();
      inkContext.lineCap = 'round';
      inkContext.lineJoin = 'round';
      inkContext.lineWidth = brush;
      inkContext.strokeStyle = color;
      inkContext.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
      inkContext.beginPath();
      inkContext.moveTo(a[0], a[1]);
      inkContext.lineTo(b[0], b[1]);
      inkContext.stroke();
      inkContext.restore();
    };
    const pointAt = event => {
      const rect = view.getBoundingClientRect();
      return [(event.clientX - rect.left) * width / rect.width, (event.clientY - rect.top) * height / rect.height];
    };

    view.onpointerdown = event => {
      view.setPointerCapture(event.pointerId);
      remember();
      last = pointAt(event);
      stroke(last, last);
      render();
    };
    view.onpointermove = event => {
      if (!last) return;
      const point = pointAt(event);
      stroke(last, point);
      last = point;
      render();
    };
    view.onpointerup = view.onpointercancel = () => {
      last = null;
    };

    const colorInput = element('input', { type: 'color', value: DEFAULT_COLOR, ariaLabel: t('Color') });
    colorInput.oninput = () => {
      color = colorInput.value;
      eraser = false;
      eraserInput.checked = false;
    };
    const sizeInput = element('input', { type: 'range', min: 1, max: 30, value: brush, ariaLabel: t('Brush size') });
    sizeInput.oninput = () => {
      brush = Number(sizeInput.value);
    };
    const eraserInput = element('input', { type: 'checkbox' });
    eraserInput.onchange = () => {
      eraser = eraserInput.checked;
    };
    const keepInput = element('input', { type: 'checkbox' });
    const button = (label, onclick, className = 'button') => element('button', { type: 'button', className, textContent: t(label), onclick });

    const undo = () => {
      if (!history.length) return;
      inkContext.putImageData(history.pop(), 0, 0);
      render();
    };
    const clear = () => {
      remember();
      inkContext.clearRect(0, 0, width, height);
      render();
    };
    const save = () => {
      const out = makeCanvas(width, height);
      const g = out.getContext('2d');
      // A transparent base lets the garment's own colour show wherever nothing was drawn.
      if (picture || !keepInput.checked) drawBase(g, width, height, picture, null);
      g.drawImage(ink, 0, 0);
      const done = finish;
      finish = null;
      done(out);
      dialog.close();
    };

    dialog.replaceChildren(
      element('h2', { textContent: t('Your print') }),
      element('p', { className: 'export-hint', textContent: t('The print is cut to the shape of the garment.') }),
      view,
      element('div', { className: 'paint-tools' },
        element('label', { className: 'paint-tool' }, colorInput),
        element('label', { className: 'paint-tool' }, sizeInput),
        element('label', { className: 'paint-tool' }, eraserInput, element('span', { textContent: t('Eraser') })),
        ...(picture ? [] : [element('label', { className: 'paint-tool' }, keepInput, element('span', { textContent: t('Keep garment colour') }))])),
      element('div', { className: 'paint-tools' },
        button('Undo', undo),
        button('Clear', clear),
        element('span', { className: 'paint-spacer' }),
        button('Cancel', () => dialog.close()),
        button('Use this print', save, 'button primary')),
    );
    render();
    dialog.showModal();
  });
}
