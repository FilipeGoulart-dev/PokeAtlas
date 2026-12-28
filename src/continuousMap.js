import projection from './data/continuous-map-anchors.json';

export const continuousAspect = projection.sourceSize[0] / projection.sourceSize[1];
export const continuousAnchors = projection.anchors;

// The atlas minimum stage width is 1000 CSS pixels. Reserve room for
// plaques at that width so the same layout remains stable when zooming.
export function layoutContinentalLabels(places, width) {
  const height = width / continuousAspect;
  const occupied = [];
  const positioned = new Map();
  const priority = (place) =>
    place.kind === 'city' || place.kind === 'town' ? 0 : place.kind === 'route' ? 2 : 1;
  const intersects = (a, b) =>
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  for (const place of [...places].sort((a, b) => priority(a) - priority(b))) {
    const anchor = continuousAnchors[place.id];
    if (!anchor) continue;
    const city = priority(place) === 0;
    const route = place.kind === 'route';
    const halfWidth = city
      ? Math.max(59, 24 + place.plaque.length * 3.2)
      : place.entrance
        ? Math.max(58, 21 + place.plaque.length * 3.5)
        : route
          ? 24
          : 25;
    const halfHeight = city ? 28 : route ? 23 : 21;
    const originX = anchor.x * width;
    const originY = anchor.y * height;
    const candidates = [[0, 0]];
    for (let radius = 16; radius <= 224; radius += 16) {
      for (let step = 0; step < 16; step++) {
        const angle = (step / 16) * Math.PI * 2;
        candidates.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
      }
    }
    for (const [dx, dy] of candidates) {
      const x = Math.max(halfWidth + 1, Math.min(width - halfWidth - 1, originX + dx));
      const y = Math.max(halfHeight + 1, Math.min(height - halfHeight - 1, originY + dy));
      const region = {
        left: x - halfWidth,
        right: x + halfWidth,
        top: y - halfHeight,
        bottom: y + halfHeight,
      };
      if (occupied.some((other) => intersects(region, other))) continue;
      occupied.push(region);
      positioned.set(place.id, { ...anchor, marker: { x: x / width, y: y / height } });
      break;
    }
  }
  return positioned;
}
