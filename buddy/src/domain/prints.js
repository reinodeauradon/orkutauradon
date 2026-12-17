import { attr, children, materialOptions, named, toIndex } from './catalog.js';

// Shirt and pants pattern layers that accept a picture of the player's own. Each one is
// clipped to its garment by the mask of the layer it grabs (ShrtLength / PantLength), so
// a picture only shows where the garment is.
export const PRINT_SLOTS = { sl2t: 'ShrtLayer2', ppt: 'PantPattern' };

// Prints saved when they lived on the plain shirt move to Shirt 2, the pattern layer.
const MOVED_LAYERS = { ShrtLayer1: 'ShrtLayer2' };

const STORAGE_KEY = 'buddyrevival-prints';
const BODY = 'Body';

const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

const loadImage = src => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

const bodyLayers = catalog => children(named(materialOptions(catalog), BODY), 'material', 'layer');
const layerNamed = (catalog, name) => bodyLayers(catalog).find(layer => attr(layer, 'name') === name);

function addTexture(catalog, item) {
  const texture = catalog.ownerDocument.createElement('texture');
  texture.setAttribute('symbol', item.symbol);
  layerNamed(catalog, item.layer).appendChild(texture);
}

function readSaved() {
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []).map(item => ({ ...item, layer: MOVED_LAYERS[item.layer] ?? item.layer }));
  } catch {
    return [];
  }
}

export class CustomPrints {
  items = readSaved();

  constructor(textures) {
    this.textures = textures;
  }

  // Adds every saved print to a buddy's wardrobe. Call before the buddy wears a look, so
  // that look codes pointing at a print resolve to it.
  async attach(buddy) {
    for (const item of this.items) {
      await this.#register(item);
      addTexture(buddy.catalog, item);
    }
  }

  // Stores a finished print (a canvas the size of the garment's texture area) in every
  // buddy's wardrobe. Returns false when it could not be saved for the next visit.
  async add(buddies, layer, canvas) {
    const item = {
      symbol: `custom:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      layer,
      src: canvas.toDataURL('image/png'),
    };
    await this.#register(item);
    for (const buddy of buddies) addTexture(buddy.catalog, item);
    this.items.push(item);
    return this.#save();
  }

  // Turns a print into a blank entry. The entry keeps its place, so the positions of the
  // other prints and of the look codes that use them do not change.
  async remove(buddies, symbol) {
    const item = this.items.find(i => i.symbol === symbol);
    if (!item) return false;
    const blank = attr(children(layerNamed(buddies[0].catalog, item.layer), 'texture')[0], 'symbol');
    for (const buddy of buddies) {
      for (const texture of children(layerNamed(buddy.catalog, item.layer), 'texture')) {
        if (attr(texture, 'symbol') === symbol) texture.setAttribute('symbol', blank);
      }
      await buddy.dress();
    }
    delete this.textures.symbols[symbol];
    item.symbol = blank;
    item.src = null;
    return this.#save();
  }

  #save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
      return true;
    } catch {
      return false;
    }
  }

  iconOf(name) {
    const frame = this.textures.symbols[name.replace(/^Icon_/, '')]?.[0];
    return frame?.src ? { url: frame.src, custom: true } : null;
  }

  // The texture area a print must fill, and the white shape of the garment within it.
  slot(buddy, id) {
    const layer = layerNamed(buddy.catalog, PRINT_SLOTS[id]);
    const material = layer.parentNode;
    const [, , width, height] = buddy.textures.data.clipRects[attr(material, 'clipRect')];
    return { layer: PRINT_SLOTS[id], width, height, guide: this.#shape(buddy, material, layer, width, height) };
  }

  async #register(item) {
    if (!item.src || this.textures.symbols[item.symbol]) return;
    const image = await loadImage(item.src);
    this.textures.symbols[item.symbol] = [{ image, src: item.src, x: 0, y: 0 }];
  }

  #shape(buddy, material, layer, width, height) {
    const owner = named(children(material, 'layer'), attr(layer, 'grabMask'))[0];
    const texture = owner && children(owner, 'texture')[toIndex(attr(owner, 'textureIndex'))];
    const names = texture
      ? children(texture, 'mask').filter(mask => mask.hasAttribute('maskSelection')).map(mask => attr(mask, 'maskSelection'))
      : [];
    const shape = makeCanvas(width, height);
    const g = shape.getContext('2d');
    for (const name of names) {
      const symbol = buddy.textures.symbol(name);
      if (symbol?.image) g.drawImage(symbol.image, symbol.x, symbol.y);
    }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, width, height);
    return shape;
  }
}
