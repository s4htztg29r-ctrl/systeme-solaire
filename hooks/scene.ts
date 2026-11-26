// Le décor : pixel art en blocs carrés, uniquement sur les bords gauche et droit.

type Pick = (col: number, row: number, dx: number, dy: number) => string | undefined

// Hasard reproductible : le même dessin à chaque rechargement.
const noise = (a: number, b: number, s = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453
  return v - Math.floor(v)
}

const GLYPHS = ['·', '+', '*', ':', '~', '=', '°', '×', '✻', '✳']

// Dessine une grille de blocs centrée sur (cx, cy). Un path par couleur, pour rester léger.
function blocks(
  cx: number, cy: number, halfW: number, halfH: number, size: number,
  pick: Pick, seed: number, texture = 0.13, ink = '#0B1020', glint = '#FFFFFF',
): string {
  const paths = new Map<string, string>()
  let pale = ''
  let deep = ''
  for (let row = -halfH; row <= halfH; row++) {
    for (let col = -halfW; col <= halfW; col++) {
      const color = pick(col, row, col / halfW, row / halfH)
      if (color === undefined) continue
      const x = cx + col * size - size / 2
      const y = cy + row * size - size / 2
      const side = size - 1
      paths.set(color, (paths.get(color) ?? '') + `M${x} ${y}h${side}v${side}h-${side}z`)
      if (noise(col, row, seed) < texture) {
        const glyph = GLYPHS[Math.floor(noise(row, col, seed + 1) * GLYPHS.length)]
        const light = noise(col, row, seed + 2) > 0.5
        const mark = `<text x="${x + side / 2}" y="${y + side / 2}">${glyph}</text>`
        if (light) pale += mark
        else deep += mark
      }
    }
  }
  let out = ''
  for (const [color, d] of paths) out += `<path fill="${color}" d="${d}"/>`
  const group = (fill: string, marks: string): string =>
    marks === '' ? '' : `<g font-size="${size}" fill="${fill}" fill-opacity=".5">${marks}</g>`
  return out + group(glint, pale) + group(ink, deep)
}

const disc = (colors: (col: number, row: number, dx: number, dy: number) => string): Pick =>
  (col, row, dx, dy) => (dx * dx + dy * dy <= 1.08 ? colors(col, row, dx, dy) : undefined)

// Une planète qui tourne : le fond et les ombres restent en place, seuls les détails
// de surface défilent, un bloc à la fois, à l'intérieur du disque.
// La carte fait deux fois la largeur du globe et se répète sans raccord.
function globe(
  id: string, cx: number, cy: number, r: number, size: number, seed: number,
  ground: (row: number) => string, feature: (col: number, row: number) => string | undefined,
  seconds: number, isRetrograde = false,
): string {
  const period = (2 * r + 1) * 2
  const inside = disc(() => 'x')
  const base = blocks(cx, cy, r, r, size, disc((_c, row) => ground(row)), seed, 0)
  const paths = new Map<string, string>()
  const side = size - 1
  for (let row = -r; row <= r; row++) {
    for (let i = 0; i < period; i++) {
      const color = feature(i, row)
      if (color === undefined) continue
      const x = cx + (i - r - period) * size - size / 2
      const y = cy + row * size - size / 2
      paths.set(color, (paths.get(color) ?? '') + `M${x} ${y}h${side}v${side}h-${side}z`)
    }
  }
  let map = ''
  for (const [color, d] of paths) map += `<path fill="${color}" d="${d}"/>`
  let clip = ''
  let lit = ''
  let dim = ''
  let night = ''
  let grain = ''
  for (let row = -r; row <= r; row++) {
    for (let col = -r; col <= r; col++) {
      if (inside(col, row, col / r, row / r) === undefined) continue
      const x = cx + col * size - size / 2
      const y = cy + row * size - size / 2
      const cell = `M${x} ${y}h${side}v${side}h-${side}z`
      clip += cell
      const v = col / r + (row / r) * 0.6
      if (v < -0.55) lit += cell
      else if (v > 0.95) night += cell
      else if (v > 0.45) dim += cell
      if (noise(col, row, seed + 4) < 0.1) {
        grain += `<text x="${x + side / 2}" y="${y + side / 2}">${GLYPHS[Math.floor(noise(row, col, seed) * GLYPHS.length)]}</text>`
      }
    }
  }
  const direction = isRetrograde ? ' reverse' : ''
  return `<clipPath id="${id}"><path d="${clip}"/></clipPath>${base}` +
    `<g clip-path="url(#${id})"><g class="roll" style="--w:${period * size}px;animation:roll ${seconds}s steps(${period}) infinite${direction}"><g id="${id}m">${map}</g><use href="#${id}m" x="${period * size}"/></g></g>` +
    `<path fill="#FFFFFF" opacity=".25" d="${lit}"/><path fill="#05071A" opacity=".3" d="${dim}"/><path fill="#05071A" opacity=".52" d="${night}"/>` +
    `<g font-size="${size}" fill="#0B1020" fill-opacity=".4">${grain}</g>`
}

const speckle = (seed: number, density: number, color: string) =>
  (col: number, row: number): string | undefined => (noise(col, row, seed) < density ? color : undefined)

const mercury = globe('p1', 158, 70, 2, 6, 11, () => '#9A9EA7', speckle(3, 0.24, '#62666F'), 22)

const venus = globe('p2', 128, 125, 3, 6, 23,
  row => (row % 3 === 0 ? '#D9B98A' : '#E8CFA0'),
  (col, row) => (noise(Math.floor(col / 3), row, 4) < 0.26 ? '#F7EAD0' : undefined), 30, true)

const EARTH_LAND = [
  '..............', '.ggg......gg..', 'gggg.....gggg.', '.gg.......ggg.',
  '..gg.....gg...', '..gg......g.gg', '...g..........',
]
const earth = globe('p3', 158, 192, 3, 7, 31,
  row => (Math.abs(row) === 3 ? '#E6F1FF' : '#2E7BD6'),
  (col, row) => (EARTH_LAND[row + 3]?.[col] === 'g' ? '#4CAF63' : undefined), 14)

const mars = globe('p4', 130, 260, 3, 6, 43,
  row => (row === -3 ? '#F3D9CC' : '#C9482F'),
  (col, row) => (row > -3 && noise(Math.floor(col / 2), row, 7) < 0.25 ? '#8E3322' : undefined), 15)

const BANDS = ['#C98B55', '#F2E2C4', '#E39A4E', '#F2E2C4', '#B8703F', '#F7EBD3', '#E39A4E',
  '#F2E2C4', '#B8703F', '#F2E2C4', '#E39A4E', '#F7EBD3', '#C98B55']
const jupiter = globe('p5', 144, 350, 6, 8, 57,
  row => BANDS[row + 6] ?? '#C98B55',
  (col, row) => {
    if ((row === 2 || row === 3) && col >= 4 && col <= 7) return '#B5482F'
    return noise(Math.floor(col / 2), row, 9) < 0.16 ? (BANDS[row + 7] ?? '#B8703F') : undefined
  }, 12)

// Anneaux : une ellipse penchée, passant derrière puis devant le globe.
const ringAt = (col: number, row: number): number => {
  const u = col * 0.96 - row * 0.28
  const v = col * 0.28 + row * 0.96
  return Math.hypot(u / 11.2, v / 3.5)
}
const ring = (front: boolean): Pick => (col, row) => {
  const d = ringAt(col, row)
  const isFront = col * 0.28 + row * 0.96 > 0
  if (isFront !== front || d < 0.67 || d > 1.06) return undefined
  return d < 0.8 ? '#B99B6B' : d < 0.87 ? undefined : '#E9D3A4'
}
const saturn =
  blocks(132, 462, 11, 7, 6, ring(false), 61, 0.08) +
  globe('p6', 132, 462, 5, 6, 67,
    row => (row % 3 === 0 ? '#CFA968' : '#E3C282'),
    (col, row) => (noise(Math.floor(col / 3), row, 13) < 0.2 ? '#F6DFA6' : undefined), 13) +
  blocks(132, 462, 11, 7, 6, ring(true), 71, 0.08)

const uranus = globe('p7', 155, 560, 4, 6, 73,
  row => (row === 1 ? '#8FE3E6' : '#67D3DA'),
  (col, row) => (noise(Math.floor(col / 3), row, 15) < 0.17 ? '#B5F1F2' : undefined), 24, true)

const neptune = globe('p8', 129, 645, 4, 6, 83,
  () => '#2F4FB5',
  (col, row) => {
    if ((row === 1 || row === 2) && col >= 2 && col <= 4) return '#17246A'
    return noise(Math.floor(col / 3), row, 17) < 0.17 ? '#7C9BEA' : undefined
  }, 18)

// Soleil : centré sur le bord gauche, donc coupé en deux.
const SUN_R = 17
const SUN_SIZE = 11
const sunBody = blocks(0, 450, SUN_R, SUN_R, SUN_SIZE, disc((c, r, x, y) => {
  const d = Math.hypot(x, y) + (noise(c, r, 5) - 0.5) * 0.16
  if (d < 0.42) return '#FFE08A'
  if (d < 0.74) return '#FFC857'
  if (d < 0.92) return '#FFB23A'
  return '#FF9F1C'
}), 97, 0.16, '#C2600A', '#FFF6D6')

const corona = (from: number, to: number, density: number, color: string, seed: number): string =>
  blocks(0, 450, 24, 24, SUN_SIZE, (c, r) => {
    const d = Math.hypot(c, r)
    return d > from && d <= to && noise(c, r, seed) < density ? color : undefined
  }, seed, 0.2, color, '#FFE08A')

// La petite mascotte orange, en combinaison spatiale au-dessus du Soleil.
const BOT_SIZE = 6
const sprite = (rows: string[], top: number, left: number, colors: Record<string, string>): string => {
  let out = ''
  rows.forEach((line, row) => {
    for (let col = 0; col < line.length; col++) {
      const color = colors[line[col] as string]
      if (color === undefined) continue
      out += `<rect x="${(col + left) * BOT_SIZE}" y="${(row + top) * BOT_SIZE}" width="${BOT_SIZE}" height="${BOT_SIZE}" fill="${color}"/>`
    }
  })
  return out
}
const SUIT = {
  w: '#E9EDF7', s: '#B4BCD0', d: '#767F99', v: '#24406E', h: '#CFE4FF',
  o: '#D97757', k: '#1A0F0C', r: '#E8604C', g: '#4CAF63', b: '#5AA9F0',
}
const paw = (left: number, name: string): string =>
  `<g class="${name}">${sprite(['ws', 'oo'], 16, left, SUIT)}</g>`
const mascot =
  `<g transform="translate(70 76)"><g class="float">` +
  // câble de sortie dans l'espace
  `<path d="M24 76C-8 90-14 118-40 112S-70 84-100 100" fill="none" stroke="#B4BCD0" stroke-width="3" stroke-dasharray="5 3" opacity=".75"/>` +
  // sac dorsal et petite flamme de propulsion
  sprite(['dd', 'sd', 'sd', 'sd', 'dd'], 10, 2, SUIT) +
  `<g class="jet">${sprite(['oo', 'o.'], 15, 2, { o: '#FFB23A' })}</g>` +
  // antenne
  sprite(['r', 'd', 'd'], -3, 13, SUIT) +
  // casque, avec la tête orange derrière la visière
  sprite([
    '....wwwwwwwwww....',
    '..wwvvvvvvvvvvww..',
    '.wvvhhvvvvvvvvvvw.',
    '.wvhoooooooooovvw.',
    '.wvhooooooooooovw.',
    '.wvvooooooooooovw.',
    '.wvvooooooooooovw.',
    '.svvooooooooooovs.',
    '.svvvoooooooooovs.',
    '..sswvvvvvvvvwss..',
  ], 0, 0, SUIT) +
  `<g class="eyes">${sprite(['k.....k', 'k.....k'], 4, 6, SUIT)}</g>` +
  // torse
  sprite([
    'ddddddddddd',
    'wwwwwwwwwws',
    'wrgbwwowows',
    'wwwwwwwowws',
    'wwwwwwowows',
    'ddddddddddd',
  ], 10, 4, SUIT) +
  `<g class="arm-left">${sprite(['.ww', 'wws', 'oo.'], 11, 1, SUIT)}</g>` +
  `<g class="arm-right">${sprite(['ww.', 'sww', '.oo'], 11, 15, SUIT)}</g>` +
  paw(4, 'step') + paw(7, 'step late') + paw(10, 'step') + paw(13, 'step late') +
  `</g></g>`

// L'étincelle orange, clin d'œil à Claude : elle tourne et respire doucement.
const spark = (x: number, y: number, size: number, seconds: number): string =>
  `<g transform="translate(${x} ${y})"><g class="spark" style="animation-duration:${seconds}s;animation-delay:-${(seconds / 3).toFixed(1)}s">` +
  `<text font-size="${size}" fill="#D97757">✻</text></g></g>`

// Comète en blocs : invisible la plupart du temps, puis traverse une marge.
const comet = (x: number, y: number, seconds: number, delay: number, color = '#D97757'): string => {
  let tail = ''
  for (let i = 0; i < 9; i++) {
    const side = i < 2 ? 6 : i < 5 ? 4 : 3
    tail += `<rect x="${x + i * 8}" y="${y - i * 5}" width="${side}" height="${side}" fill="${i < 2 ? '#FFF6D6' : color}" opacity="${(1 - i * 0.1).toFixed(1)}"/>`
  }
  return `<g class="comet" opacity="0" style="animation-duration:${seconds}s;animation-delay:${delay}s">${tail}</g>`
}

// Une lune qui tourne autour de la Terre, et un petit satellite orange autour de Neptune.
const orbit = (cx: number, cy: number, radius: number, seconds: number, color: string, side: number): string =>
  `<g transform="translate(${cx} ${cy})"><g class="orbit" style="animation-duration:${seconds}s">` +
  `<rect x="${radius - side / 2}" y="${-side / 2}" width="${side}" height="${side}" fill="${color}"/></g></g>`

const cube = (x: number, y: number, side: number, color: string, opacity = 1): string =>
  `<rect x="${Math.round(x - side / 2)}" y="${Math.round(y - side / 2)}" width="${side}" height="${side}" fill="${color}" opacity="${opacity.toFixed(2)}"/>`

const SURFACE = SUN_R * SUN_SIZE

// Rayons en pointillés : ils tournent lentement et ondulent vers l'extérieur.
const rays = (() => {
  let out = ''
  for (let i = 0; i < 28; i++) {
    const length = i % 2 === 0 ? 8 : 5
    let beam = ''
    for (let k = 0; k < length; k++) {
      beam += cube(SURFACE + 14 + k * 11, 0, k < 3 ? 6 : 4, k < 3 ? '#FFB23A' : '#E07A1F', 0.75 - k * 0.075)
    }
    out += `<g transform="rotate(${((i * 360) / 28).toFixed(1)})"><g class="ray" style="animation-delay:-${((i * 7) % 11) * 0.55}s">${beam}</g></g>`
  }
  return `<g transform="translate(0 450)"><g class="turn">${out}</g></g>`
})()

// Éruption : une boucle de plasma qui s'élève de la surface, puis une gerbe qui s'échappe.
const eruption = (angle: number, height: number, width: number, seconds: number, delay: number): string => {
  let loop = ''
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    const x = Math.sin(Math.PI * t) * height
    const y = (t - 0.5) * width + Math.sin(Math.PI * 2 * t) * 6
    loop += cube(x, y, 9, i % 3 === 0 ? '#FFE08A' : '#FF9F1C') + cube(x - 8, y, 6, '#E8541C', 0.85)
  }
  let burst = ''
  for (let i = 0; i < 9; i++) {
    burst += cube(height * 0.7 + noise(i, 1, angle) * 34, (noise(i, 2, angle) - 0.5) * width,
      noise(i, 3, angle) > 0.6 ? 7 : 4, i % 2 === 0 ? '#FFC857' : '#FF7A1C')
  }
  const timing = `style="animation-duration:${seconds}s;animation-delay:-${delay}s"`
  return `<g transform="translate(0 450) rotate(${angle}) translate(${SURFACE - 6} 0)">` +
    `<g class="erupt" ${timing} opacity=".75">${loop}</g><g class="burst" ${timing} opacity="0">${burst}</g></g>`
}
const eruptions = eruption(-48, 66, 80, 11, 4) + eruption(-8, 46, 56, 8, 1) +
  eruption(27, 74, 90, 13, 9) + eruption(58, 40, 48, 9, 6)

// Étoiles : des pixels isolés, répartis dans une bande verticale.
function stars(count: number, seed: number, width: number): string {
  let out = ''
  for (let i = 0; i < count; i++) {
    const x = Math.floor(noise(i, 1, seed) * (width - 6)) + 3
    const y = Math.floor(noise(i, 2, seed) * 890) + 5
    const side = noise(i, 3, seed) > 0.85 ? 3 : 2
    const color = ['#FFFFFF', '#BFD4FF', '#FFE9B8'][Math.floor(noise(i, 4, seed) * 3)]
    const rest = (0.35 + noise(i, 5, seed) * 0.5).toFixed(2)
    const twinkle = i % 2 === 0
      ? ` class="tw" style="animation-duration:${(5 + noise(i, 6, seed) * 6).toFixed(1)}s;animation-delay:-${(noise(i, 7, seed) * 9).toFixed(1)}s"`
      : ''
    out += `<rect x="${x}" y="${y}" width="${side}" height="${side}" fill="${color}" opacity="${rest}"${twinkle}/>`
  }
  return out
}

const drift = (body: string, seconds: number, delay: number): string =>
  `<g class="drift" style="animation-duration:${seconds}s;animation-delay:-${delay}s">${body}</g>`

const STYLE = `
text { font-family: monospace; text-anchor: middle; dominant-baseline: central; }
.float { animation: float 7s ease-in-out infinite; }
.eyes { transform-box: fill-box; transform-origin: center; animation: blink 5s infinite; }
.step { animation: step 1.8s steps(1) infinite; }
.late { animation-delay: -0.9s; }
.arm-right { animation: wave 8s steps(1) infinite; }
.spark { animation: spin 10s ease-in-out infinite; }
.orbit { animation: spin-full 16s linear infinite; }
.comet { animation: comet 20s linear infinite; }
.turn { animation: spin-full 140s linear infinite; }
.ray { animation: ray 6s ease-in-out infinite; }
.erupt { transform-origin: 0px 0px; animation: erupt 10s ease-in-out infinite; }
.burst { animation: burst 10s ease-out infinite; }
.jet { animation: jet 2.4s ease-in-out infinite; }
.tw { animation: twinkle 7s ease-in-out infinite; }
.drift { animation: drift 18s ease-in-out infinite alternate; }
.sun { transform-origin: 0px 450px; animation: pulse 9s ease-in-out infinite; }
.halo { animation: glow 9s ease-in-out infinite; }
.flare { animation: glow 13s ease-in-out -5s infinite; }
@keyframes float { 0%, 100% { transform: translate(0px, -7px) rotate(-2deg); } 50% { transform: translate(5px, 7px) rotate(3deg); } }
@keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
@keyframes step { 0% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
@keyframes wave { 0%, 60% { transform: translateY(0px); } 65%, 75%, 85% { transform: translateY(-12px); } 70%, 80%, 90% { transform: translateY(-4px); } 95% { transform: translateY(0px); } }
@keyframes spin { 0%, 100% { transform: rotate(0deg) scale(0.75); opacity: 0.45; } 50% { transform: rotate(90deg) scale(1.15); opacity: 1; } }
@keyframes spin-full { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes comet { 0% { transform: translate(60px, -40px); opacity: 0; } 4% { opacity: 0.9; } 16% { opacity: 0.8; } 22% { transform: translate(-100px, 60px); opacity: 0; } 100% { transform: translate(-100px, 60px); opacity: 0; } }
@keyframes ray { 0%, 100% { transform: translateX(-4px); opacity: 0.35; } 50% { transform: translateX(10px); opacity: 1; } }
@keyframes erupt { 0%, 100% { transform: scale(0.1, 0.5); opacity: 0; } 15% { opacity: 1; } 50% { transform: scale(1, 1); opacity: 1; } 75% { transform: scale(1.3, 1.15); opacity: 0; } 76% { transform: scale(0.1, 0.5); opacity: 0; } }
@keyframes burst { 0%, 45% { transform: translateX(-20px); opacity: 0; } 55% { opacity: 0.95; } 90%, 100% { transform: translateX(55px); opacity: 0; } }
@keyframes jet { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
@keyframes roll { from { transform: translateX(0px); } to { transform: translateX(var(--w)); } }
@keyframes twinkle { 0%, 100% { opacity: 0.9; } 50% { opacity: 0.15; } }
@keyframes drift { from { transform: translate(-2px, -3px); } to { transform: translate(2px, 3px); } }
@keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
@keyframes glow { 0%, 100% { opacity: 0.45; } 50% { opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
/* fenêtre étroite : le décor s'efface un peu pour laisser lire */
@media (max-width: 800px) { .art { opacity: 0.45; } }
`.replace(/\/\*[^]*?\*\//g, '')

export const SCENE =
  `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">` +
  `<style>${STYLE}</style>` +
  `<rect width="100%" height="100%" fill="#0B1020"/>` +
  // Étoiles des deux marges
  `<svg x="0" y="0" width="22%" height="100%" viewBox="0 0 260 900" preserveAspectRatio="xMinYMid slice">${stars(34, 101, 260)}${comet(120, 790, 17, 6)}${comet(150, 55, 21, 13, '#8FE3E6')}${comet(70, 250, 29, 3, '#BFD4FF')}</svg>` +
  `<svg x="78%" y="0" width="22%" height="100%" viewBox="0 0 260 900" preserveAspectRatio="xMaxYMid slice">${stars(34, 211, 260)}${comet(90, 740, 23, 2)}${comet(110, 90, 19, 9, '#BFD4FF')}${comet(60, 430, 27, 16)}${comet(100, 860, 15, 11, '#8FE3E6')}</svg>` +
  // Soleil, collé au bord gauche
  `<svg class="art" x="0" y="0" width="19%" height="100%" viewBox="0 0 270 900" preserveAspectRatio="xMinYMid meet" overflow="hidden">` +
  `<g class="halo" opacity=".65">${corona(17.6, 20, 0.5, '#B8641A', 103)}</g>` +
  `<g class="flare" opacity=".6">${corona(20, 23.5, 0.14, '#8A4A1C', 107)}</g>` +
  `${rays}<g class="sun">${sunBody}</g>${eruptions}` +
  mascot + spark(222, 112, 22, 9) + spark(52, 62, 14, 12) + spark(150, 770, 17, 10) + `</svg>` +
  // Planètes, collées au bord droit
  `<svg class="art" x="81%" y="0" width="19%" height="100%" viewBox="0 0 210 900" preserveAspectRatio="xMaxYMin meet">` +
  drift(mercury, 15, 2) + drift(venus, 19, 11) + drift(earth + orbit(158, 192, 34, 14, '#D8DCE6', 6), 17, 6) + drift(mars, 21, 15) +
  drift(jupiter, 26, 4) + drift(saturn, 24, 17) + drift(uranus, 22, 9) + drift(neptune + orbit(129, 645, 36, 19, '#D97757', 6), 28, 13) +
  spark(72, 215, 18, 11) + spark(60, 610, 13, 8) +
  `</svg></svg>`
