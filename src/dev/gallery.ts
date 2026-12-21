/**
 * Galerie de développement : affiche tous les décors et bâtiments générés de V2 (ouvrir /gallery.html avec
 * `npm run dev`). Utile pour régler la direction artistique sans parcourir la carte. Non inclus dans le jeu.
 */
import { paintObject } from '../art/TextureFactory';
import { hashString } from '../art/canvasUtils';
import { CATALOG_V2, ensureLevelTypes } from '../world/catalogV2';

const grid = document.getElementById('grid');
const filter = new URLSearchParams(location.search).get('only');
ensureLevelTypes(CATALOG_V2, 'terrace_4x3');
ensureLevelTypes(CATALOG_V2, 'stairs_2x3_x-');
for (const [type, definition] of Object.entries(CATALOG_V2)) {
  if (filter && !type.includes(filter)) continue;
  const [fw, fh] = definition.footprint;
  const painted = paintObject(definition, fw, fh, hashString(type));
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = `${type} (${fw}×${fh})`;
  painted.canvas.style.width = `${Math.min(520, painted.canvas.width * 0.5)}px`;
  figure.append(painted.canvas, caption);
  grid?.append(figure);
}
