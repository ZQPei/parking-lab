const paths={
  lesson:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v7',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  podium:'M2 20v-9h6v9zm6 0V4h8v16zm8 0v-6h6v6z',
  shuffle:'M3 6h2q3 0 6 6t6 6h4m-3-3 3 3-3 3M3 18h2q2 0 4-3m4-6q2-3 4-3h4m-3-3 3 3-3 3',
  options:'M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  alert:'M11 4 2 20h20L13 4q-1-2-2 0M12 10v4m0 3h.01',
  slow:'M3 17a10 10 0 1 1 18 0M12 14 7 10m5 4h.01',
  focus:'M3 8V4h5m8 0h5v4m0 8v4h-5M8 20H3v-4M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
  top:'M5 3h14v18H5zM8 8h8M8 16h8M2 9h2m16 0h2',
  driver:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M2 11h6l4 4 4-4h6M12 15v6M10 8h4',
  chase:'M3 18v-6l3-7h12l3 7v6H3zM4 10h16M6 14h3m6 0h3M5 18v2m14-2v2',
  rear:'M2 7l2-2h16l2 2v9l-2 2H4l-2-2zM12 5V2m-6 9h12m-8-3-4 3 4 3',
  bay:'M3 3v18h18V3M8 7h8v10H8zM10 10h4',
  parallel:'M2 4h20M2 20h20M6 8h12v8H6zM15 10v4',
  angle:'M9 3L2 20h13L22 3M12 7l-3.5 9h4L16 7z',
  expand:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
  shrink:'M4 8h4V4m8 0v4h4M4 16h4v4m8 0v-4h4',
  help:'M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2M12 17h.01',
  sound:'M11 4 6 9H3v6h3l5 5zM15 8q4 4 0 8M18 5q7 7 0 14',
  mute:'M11 4 6 9H3v6h3l5 5zM16 9l6 6m0-6-6 6',
  clock:'M21 13a9 9 0 1 1-18 0a9 9 0 0 1 18 0M10 1h4M12 4V1m0 12 4-4M19 6l2-2',
  cone:'M4 20 10 3h4l6 17M2 20h20M8 9h8M6 15h12',
  undo:'M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12h-2',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  steps:'M3 19h6v-6h6V7h6M4 4l5 5M5 9h4V5',
  guide:'M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18h9a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h9',
  bulb:'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4m-2-4v-6l2-2m-2 2-2-2',
  play:'M5 3Q5 1 7 2L21 11Q23 12 21 13L7 22Q5 23 5 21Z',
  stop:'M5 5h14v14H5z',
  left:'M20 12H4m7-7-7 7 7 7',
  right:'M4 12h16m-7-7 7 7-7 7',
  up:'M12 20V4m-7 7 7-7 7 7',
  down:'M12 4v16m-7-7 7 7 7-7',
  return:'M3 8h13a5 5 0 0 1 0 10H8M8 3 3 8l5 5',
  brake:'M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M19 12a7 7 0 1 1-14 0a7 7 0 0 1 14 0M12 9v4m0 2h.01',
  trophy:'M6 3h12v6a6 6 0 1 1-12 0zM6 5H2q0 8 6 8m10-8h4q0 8-6 8m-4 2v6m-5 0h10',
  close:'M6 6l12 12M6 18 18 6'
}
export function icon(el,name){
  el.querySelector('svg')?.remove()
  el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(['play','stop'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>')
}
document.querySelectorAll('[data-ic]').forEach(el=>icon(el,el.dataset.ic))
