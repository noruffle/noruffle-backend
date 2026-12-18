const paths = {
  home: 'M3 10Q3 8.6 4.1 7.8L10.4 3Q12 1.8 13.6 3L19.9 7.8Q21 8.6 21 10V18Q21 21 18 21H6Q3 21 3 18Z',
  tags: 'M3 7l.5 6.2L11 20.7a2.8 2.8 0 0 0 4 0l3.7-3.7a2.8 2.8 0 0 0 0-4l-7.5-7.5L5 5Q3 5 3 7ZM6.9 9.1h.1M6 2l6.5.5 8.1 8.1q1.6 1.6.7 3.6',
  bulb: 'M9 17c0-3-3-3-3-7a6 6 0 0 1 12 0c0 4-3 4-3 7ZM10 21h4M12 17v-6m-2-2 2 2 2-2M2 5l1 .7M6 1l.6 1M18 1l-.6 1M22 5l-1 .7',
  save: 'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v15.3q0 1.3-1.1.6L12 17l-5.9 3.9Q5 21.6 5 20.3Z',
  moon: 'M20.7 14.3A9.1 9.1 0 0 1 9.7 3.2a9.2 9.2 0 1 0 11 11.1Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m11 9h-2M12 23v-2M1 12h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  down: 'M6 9l6 6 6-6',
  external: 'M5 19 18 6M6 6h12v12',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  close: 'M6 6l12 12M6 18 18 6',
  like: 'M20.4 5.7a5.6 5.6 0 0 0-8 .1L12 6.3l-.5-.5a5.6 5.6 0 0 0-8 .1C-.9 10.6 4.6 16.4 12 21c7.5-4.8 12.9-10.5 8.4-15.3Z',
  reply: 'M21 11.7A9 9 0 1 0 7.3 19.4L3.8 21l4.8-1a9 9 0 0 0 12.4-8.3Z',
  share: 'M21.5 3 3 9.9q-1 .4 0 1l7.2 3.2 3.1 7.1q.5 1.1 1 0Z M10.2 14.1 21.5 3',
  repost: 'M2 12V9a3 3 0 0 1 3-3h13l-3.3-3.2M18 6l-3.3 3.3M22 12v3a3 3 0 0 1-3 3H6l3.3-3.3M6 18l3.3 3.2',
}
export function icon(name, filled = false) {
  let body = '<path d="' + paths[name] + '" fill="' + (filled ? 'currentColor' : 'none') + '"/>'
  if (name === 'more')
    body = [4, 12, 20].map((x) => '<circle cx="' + x + '" cy="12" r="1" fill="currentColor"/>').join('')
  if (name === 'verified')
    body =
      '<path fill="#579beb" stroke="#579beb" d="M12 1 15 3 19 3.8 20 7.5 22.8 11 21 14.2 21 17.4 17.6 19 15.5 22.1 12 21 8.5 22.1 6.4 19 3 17.4 3 14.2 1.2 11 4 7.5 5 3.8 9 3Z"/><path d="m7.5 12 3 3 6-6" stroke="white" stroke-width="2.6"/>'
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    body +
    '</svg>'
  )
}
