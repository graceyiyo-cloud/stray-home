// 捏模型：把橢球和圓錐膠囊用距離場平滑相接，取出一張完整的表面，順便算好骨架權重
// 原件：{ t:'e', p:[x,y,z], r:[rx,ry,rz], b:骨頭, k:相接的柔軟度, rot:[x,y,z] } 橢球
//       { t:'c', a:[...], z:[...], ra, rz, b, k }                                兩端粗細不同的膠囊
//       加 sub:true 代表挖掉
const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

function prep(q) {
  const o = { ...q, k: q.k ?? 0.02 };
  if (q.t === 'e') {
    if (q.rot) { const [x, y, z] = q.rot, cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z); // 世界轉區域（旋轉矩陣的轉置）
      o.m = [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy]; }
    const m = Math.max(...q.r); o.lo = q.p.map((v) => v - m); o.hi = q.p.map((v) => v + m);
  } else {
    const m = Math.max(q.ra, q.rz); o.d = [q.z[0] - q.a[0], q.z[1] - q.a[1], q.z[2] - q.a[2]]; o.dd = o.d[0] ** 2 + o.d[1] ** 2 + o.d[2] ** 2 || 1e-9;
    o.lo = q.a.map((v, i) => Math.min(v, q.z[i]) - m); o.hi = q.a.map((v, i) => Math.max(v, q.z[i]) + m);
  }
  return o;
}
function sd(q, x, y, z) {
  if (q.t === 'e') {
    let dx = x - q.p[0], dy = y - q.p[1], dz = z - q.p[2];
    if (q.m) { const m = q.m, a = m[0] * dx + m[1] * dy + m[2] * dz, b = m[3] * dx + m[4] * dy + m[5] * dz, c = m[6] * dx + m[7] * dy + m[8] * dz; dx = a; dy = b; dz = c; }
    const r = q.r, a = dx / r[0], b = dy / r[1], c = dz / r[2], k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (c / r[2]) ** 2);
    return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
  }
  const ax = x - q.a[0], ay = y - q.a[1], az = z - q.a[2], h = Math.max(0, Math.min(1, (ax * q.d[0] + ay * q.d[1] + az * q.d[2]) / q.dd));
  return Math.hypot(ax - h * q.d[0], ay - h * q.d[1], az - h * q.d[2]) - (q.ra + (q.rz - q.ra) * h);
}

function nets(G, nx, ny, nz, lo, cell) {
  const sxy = nx * ny;
  // 表面網（surface nets）：每個跨越表面的格子放一個點，再把相鄰的點接成面
  const id = new Int32Array(sxy * nz).fill(-1), pos = [], C = [0, 1, nx, nx + 1, sxy, sxy + 1, sxy + nx, sxy + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n = i + j * nx + k * sxy; let m = 0; for (let c = 0; c < 8; c++) if (G[n + C[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, t = 0; for (const [a, b] of E) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const ga = G[n + C[a]], gb = G[n + C[b]], f = ga / (ga - gb); x += (a & 1) + ((b & 1) - (a & 1)) * f; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * f; z += (a >> 2) + ((b >> 2) - (a >> 2)) * f; t++; }
    id[n] = pos.length / 3; pos.push(lo[0] + (i + x / t) * cell, lo[1] + (j + y / t) * cell, lo[2] + (k + z / t) * cell);
  }
  const idx = [], quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const n = i + j * nx + k * sxy, s = G[n] < 0;
    if (s !== G[n + 1] < 0) quad(id[n - nx - sxy], id[n - sxy], id[n], id[n - nx], s);
    if (s !== G[n + nx] < 0) quad(id[n - 1 - sxy], id[n - 1], id[n], id[n - sxy], s);
    if (s !== G[n + sxy] < 0) quad(id[n - 1 - nx], id[n - nx], id[n], id[n - 1], s);
  }
  return { pos, idx };
}

// 用任意距離函式刻出形狀；mirror 代表左右對稱，只算一半
export function carve(F, lo, hi, cell, { mirror = false, relax = 2 } = {}) {
  lo = lo.map((v) => v - cell * 2); hi = hi.map((v) => v + cell * 2); let nx = Math.ceil((hi[0] - lo[0]) / cell) + 1; if (mirror) { const h = Math.ceil(hi[0] / cell); nx = h * 2 + 1; lo[0] = -h * cell; }
  const ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1, sxy = nx * ny, G = new Float32Array(sxy * nz), mid = (nx - 1) / 2;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = mirror ? mid : 0; i < nx; i++) { const d = F(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell), n = i + j * nx + k * sxy; G[n] = d; if (mirror) G[n + (mid - i) * 2] = d; }
  const { pos, idx } = nets(G, nx, ny, nz, lo, cell), N = pos.length / 3, nor = new Float32Array(N * 3), ao = new Float32Array(N), e = cell * 0.35;
  for (let v = 0; v < N; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx = 0, gy = 1, gz = 0;
    for (let r = 0; r <= relax; r++) { gx = F(x + e, y, z) - F(x - e, y, z); gy = F(x, y + e, z) - F(x, y - e, z); gz = F(x, y, z + e) - F(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (r < relax) { const d = Math.max(-cell, Math.min(cell, F(x, y, z))) * 0.9; x -= gx * d; y -= gy * d; z -= gz * d; } }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 3] = gx; nor[v * 3 + 1] = gy; nor[v * 3 + 2] = gz; let o = 0; for (const h of [cell * 2, cell * 5]) o += Math.max(0, h - F(x + gx * h, y + gy * h, z + gz * h)) / h; ao[v] = Math.max(0, 1 - o * 0.55);
  }
  return { position: new Float32Array(pos), normal: nor, index: idx, ao, count: N };
}
export const SD = { smin, smax, box: (x, y, z, hx, hy, hz, r) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; }, rect: (x, y, hx, hy, r) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; } };

export function sculpt(list, { cell = 0.01, sigma = 0.012, relax = 2 } = {}) {
  const P = list.map(prep), F = (x, y, z) => { let d = 1; for (const q of P) { const s = sd(q, x, y, z); d = q.sub ? smax(d, -s, q.k) : smin(d, s, q.k); } return d; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of P) if (!q.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.lo[i]); hi[i] = Math.max(hi[i], q.hi[i]); }
  const pad = cell * 2.5; for (let i = 0; i < 3; i++) { lo[i] -= pad; hi[i] += pad; }
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1, sxy = nx * ny, G = new Float32Array(sxy * nz).fill(1);
  for (const q of P) {
    const e = q.k + cell * 2, i0 = Math.max(0, Math.floor((q.lo[0] - e - lo[0]) / cell)), i1 = Math.min(nx - 1, Math.ceil((q.hi[0] + e - lo[0]) / cell)), j0 = Math.max(0, Math.floor((q.lo[1] - e - lo[1]) / cell)), j1 = Math.min(ny - 1, Math.ceil((q.hi[1] + e - lo[1]) / cell)), k0 = Math.max(0, Math.floor((q.lo[2] - e - lo[2]) / cell)), k1 = Math.min(nz - 1, Math.ceil((q.hi[2] + e - lo[2]) / cell));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const n = i + j * nx + k * sxy, d = sd(q, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); G[n] = q.sub ? smax(G[n], -d, q.k) : smin(G[n], d, q.k); }
  }
  const { pos, idx } = nets(G, nx, ny, nz, lo, cell);
  // 把點拉回真正的表面，順便得到乾淨的法線
  const N = pos.length / 3, nor = new Float32Array(N * 3), ao = new Float32Array(N), e = cell * 0.35, si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), near = new Int16Array(N);
  const S = P.filter((q) => !q.sub), B = Math.max(...S.map((q) => q.b ?? 0)) + 1, acc = new Float64Array(B);
  for (let v = 0; v < N; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx = 0, gy = 1, gz = 0;
    for (let r = 0; r <= relax; r++) {
      gx = F(x + e, y, z) - F(x - e, y, z); gy = F(x, y + e, z) - F(x, y - e, z); gz = F(x, y, z + e) - F(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (r < relax) { const d = Math.max(-cell, Math.min(cell, F(x, y, z))); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 3] = gx; nor[v * 3 + 1] = gy; nor[v * 3 + 2] = gz;
    let o = 0; for (const h of [cell * 2, cell * 5]) o += Math.max(0, h - F(x + gx * h, y + gy * h, z + gz * h)) / h; ao[v] = Math.max(0, 1 - o * 0.62);
    acc.fill(0); let bd = 1e9; S.forEach((q, i) => { const d = sd(q, x, y, z); if (d < bd) { bd = d; near[v] = i; } acc[q.b ?? 0] += Math.exp(-Math.max(0, d) / sigma); });
    let sum = 0; for (let c = 0; c < 4; c++) { let best = 0, bi = 0; for (let b = 0; b < B; b++) if (acc[b] > best) { best = acc[b]; bi = b; } si[v * 4 + c] = bi; sw[v * 4 + c] = best; sum += best; acc[bi] = 0; }
    for (let c = 0; c < 4; c++) sw[v * 4 + c] /= sum || 1;
  }
  return { position: new Float32Array(pos), normal: nor, index: idx, skinIndex: si, skinWeight: sw, ao, near, prims: S, count: N, field: F };
}
