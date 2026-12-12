const { stripHTML } = require('hexo-util')

hexo.extend.generator.register('search-index', ({ posts }) => ({
  path: 'search.json',
  data: JSON.stringify(posts.sort('-date').map(post => ({
    title: post.title,
    url: hexo.config.root + post.path,
    text: stripHTML(post.content).replace(/\s+/g, ' ')
  })))
}))

// Project a height field from back to front so nearer slopes hide distant ones.
hexo.extend.generator.register('terrain', () => {
  const rows = []
  for (let j = 0; j <= 52; j++) {
    const v = j / 52
    const row = []
    for (let i = 0; i <= 80; i++) {
      const u = i / 80
      const hill = (x, y, w, d) => Math.exp(-(((u-x)/w)**2 + ((v-y)/d)**2))
      const z = 189*hill(.55,.39,.14,.23) + 102*hill(.29,.53,.145,.19)
        + 94*hill(.77,.5,.12,.22) + 54*hill(.47,.76,.18,.15)
      const ripple = Math.sin(24*u + 9*v) + Math.sin(33*v - 15*u)
      const x = 55 + 419*u + 126*(v-.5)
      const y = 157 + 155*v - 43*(u-.5) - z*(1+.06*ripple) + 5*ripple
      row.push(x.toFixed(1) + ',' + y.toFixed(1))
    }
    rows.push(row)
  }
  const strips = rows.slice(1).map((row, i) => {
    const prev = rows[i]
    const lines = row.map((p,k) => 'M'+prev[k]+'L'+p).join('')
    return '<path fill="var(--bg)" stroke="none" d="M'+prev.join(' ')+'L'+[...row].reverse().join(' ')+'Z"/>'+
      '<path d="M'+row.join(' ')+lines+'"/>'
  })
  return { path: 'terrain.svg', data: '<svg id="light" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 530 350" fill="none" stroke="#4ade80" stroke-width=".75"><style>svg{--bg:#0a0a0a}svg:target{--bg:#fafafa;stroke:#15803d}</style><g>'+strips.join('')+'</g></svg>' }
})
