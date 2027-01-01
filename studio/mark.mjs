// The mark: a crescent moon that is also a croissant, holding one round sweet. Geometry only, so every size comes from here.
const P = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)].map((n) => +n.toFixed(2)).join(' ');
export function mark({ ink = '#3b1a17', gap = '#fbf3e6', sweet = '#c22036' } = {}) {
  // outer circle r=44 at 50,52; inner circle r=30 offset up and to the right
  const ox = 48,
    oy = 53,
    R = 42,
    ix = 60,
    iy = 40,
    r = 31;
  const d = Math.hypot(ix - ox, iy - oy),
    base = Math.atan2(iy - oy, ix - ox),
    h = Math.acos((R * R + d * d - r * r) / (2 * R * d));
  const t1 = P(ox, oy, R, base + h),
    t2 = P(ox, oy, R, base - h);
  const body = `M${t1}A${R} ${R} 0 1 1 ${t2}A${r} ${r} 0 1 0 ${t1}Z`;
  const back = base + Math.PI,
    folds = [-1.32, -0.8, -0.27, 0.27, 0.8, 1.32]
      .map((k) => {
        const a = back + k,
          b = back + k * 0.93;
        return `M${P(ox, oy, R + 2, a)}Q${P(ox, oy, R * 0.74, a + k * 0.1)} ${P(ix, iy, r - 2, b + k * 0.2)}`;
      })
      .join('');
  return `<path fill="${ink}" d="${body}"/><path fill="none" stroke="${gap}" stroke-width="2.6" stroke-linecap="round" d="${folds}"/><circle cx="66" cy="36" r="9.5" fill="${sweet}"/>`;
}
