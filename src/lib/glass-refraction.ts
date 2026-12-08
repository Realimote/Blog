// Adapted from Shu Ding's liquid-glass.js under the MIT license.
// https://github.com/shuding/liquid-glass — see public/licenses/shuding-liquid-glass.txt.

const svgNamespace = 'http://www.w3.org/2000/svg';
const displacementScale = 28;

function smoothStep(a: number, b: number, t: number) {
  t = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function roundedRectSDF(x: number, y: number, width: number, height: number, radius: number) {
  const qx = Math.abs(x) - width + radius;
  const qy = Math.abs(y) - height + radius;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - radius;
}

function makeDisplacementMap(
  context: CanvasRenderingContext2D, width: number, height: number, radius: number, bevel: number,
) {
  const { canvas } = context;
  canvas.width = width;
  canvas.height = height;
  const map = context.createImageData(width, height);
  const halfWidth = width / 2;
  const halfHeight = height / 2;

  for (let row = 0; row < height; row += 1) {
    const y = row + 0.5 - halfHeight;
    for (let column = 0; column < width; column += 1) {
      const x = column + 0.5 - halfWidth;
      const index = (row * width + column) * 4;
      const distance = roundedRectSDF(x, y, halfWidth, halfHeight, radius);
      const displacement = smoothStep(-bevel, 0, distance);
      const scaled = smoothStep(0, 1, displacement);

      // Aim each sample toward the capsule's nearest axis or corner center.
      // Long straight edges receive perpendicular displacement along their entire length.
      const dx = Math.sign(x) * Math.max(0, Math.abs(x) - halfWidth + radius);
      const dy = Math.sign(y) * Math.max(0, Math.abs(y) - halfHeight + radius);
      const length = Math.hypot(dx, dy) || 1;
      map.data[index] = (0.5 - dx / length * scaled * 0.46) * 255;
      map.data[index + 1] = (0.5 - dy / length * scaled * 0.46) * 255;
      map.data[index + 3] = 255;
    }
  }

  context.putImageData(map, 0, 0);
  return canvas.toDataURL();
}

export function addGlassRefraction(surfaces: NodeListOf<HTMLElement>) {
  // Some engines parse backdrop-filter: url() without painting SVG displacement.
  if (!('chrome' in window) || !CSS.supports('backdrop-filter', 'url("#glass")')) return;

  const context = document.createElement('canvas').getContext('2d');
  if (!context) return;

  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  const defs = document.createElementNS(svgNamespace, 'defs');
  svg.append(defs);
  document.body.append(svg);

  const filters = new Map<HTMLElement, {
    filter: SVGFilterElement;
    image: SVGFEImageElement;
    size?: string;
  }>();

  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (!(target instanceof HTMLElement)) continue;
      const lens = filters.get(target);
      const width = target.clientWidth;
      const height = target.clientHeight;
      if (!lens || !width || !height) continue;

      const style = getComputedStyle(target);
      const radius = Math.min(parseFloat(style.borderTopLeftRadius) - target.clientLeft, width / 2, height / 2);
      const bevel = parseFloat(style.getPropertyValue('--glass-bevel'));
      const size = [width, height, radius, bevel].join('/');
      if (lens.size === size) continue;

      const map = makeDisplacementMap(context, width, height, radius, bevel);
      lens.filter.setAttribute('width', String(width));
      lens.filter.setAttribute('height', String(height));
      lens.image.setAttribute('width', String(width));
      lens.image.setAttribute('height', String(height));
      lens.image.setAttribute('href', map);
      if (!lens.size) target.style.setProperty('--glass-refraction', `url("#${lens.filter.id}")`);
      lens.size = size;
    }
  });

  surfaces.forEach((surface, index) => {
    const filter = document.createElementNS(svgNamespace, 'filter');
    filter.id = `nav-glass-lens-${index}`;
    filter.setAttribute('filterUnits', 'userSpaceOnUse');
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    filter.setAttribute('x', '0');
    filter.setAttribute('y', '0');

    const image = document.createElementNS(svgNamespace, 'feImage');
    image.setAttribute('result', 'lens');
    const displacement = document.createElementNS(svgNamespace, 'feDisplacementMap');
    displacement.setAttribute('in', 'SourceGraphic');
    displacement.setAttribute('in2', 'lens');
    displacement.setAttribute('xChannelSelector', 'R');
    displacement.setAttribute('yChannelSelector', 'G');
    displacement.setAttribute('scale', String(displacementScale));
    filter.append(image, displacement);
    defs.append(filter);
    filters.set(surface, { filter, image });
    observer.observe(surface, { box: 'border-box' });
  });
}
