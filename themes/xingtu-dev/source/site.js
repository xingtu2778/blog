const root = document.documentElement
document.querySelector('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'
  try { localStorage.setItem('xingtu-theme', root.dataset.theme) } catch {}
}

const intro = document.querySelector('.intro h2')
if (intro) {
  try {
    if (!sessionStorage.getItem('intro')) intro.classList.add('typing')
    sessionStorage.setItem('intro', '1')
  } catch {}
}

const dialog = document.querySelector('dialog')
const input = dialog.querySelector('input')
const results = document.querySelector('#results')
let posts
function showResults() {
  if (!posts) return
  const query = input.value.trim().toLowerCase()
  const hits = posts.filter(p => (p.title + ' ' + p.text).toLowerCase().includes(query))
  results.replaceChildren()
  for (const post of hits) {
    const link = document.createElement('a')
    link.href = post.url
    link.textContent = post.title
    results.append(link)
  }
  if (!hits.length) results.textContent = '没有找到相关文章'
}
async function openSearch() {
  if (dialog.open) return
  dialog.showModal()
  input.select()
  if (!posts) {
    results.textContent = '正在加载…'
    try {
      const response = await fetch('/search.json')
      if (!response.ok) throw new Error()
      posts = await response.json()
    } catch {
      results.textContent = '加载失败，请关闭后重试'
      return
    }
  }
  showResults()
}
document.querySelector('#search').onclick = openSearch
input.oninput = showResults
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  }
})
dialog.onkeydown = event => {
  const links = [...results.querySelectorAll('a')]
  if (event.key === 'Enter' && event.target === input) {
    event.preventDefault()
    links[0]?.click()
  }
  if (['ArrowDown','ArrowUp'].includes(event.key)) {
    event.preventDefault()
    const next = links.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1)
    ;(links[next] || input).focus()
  }
}

const progress = document.querySelector('#progress')
if (progress) {
  const update = () => {
    const distance = root.scrollHeight - innerHeight
    progress.style.transform = 'scaleX(' + (distance > 0 ? Math.min(1,scrollY/distance) : 1) + ')'
  }
  addEventListener('scroll', update, {passive:true})
  addEventListener('resize', update)
  addEventListener('load', update)
  update()
}
for (const block of document.querySelectorAll('figure.highlight')) {
  const code = block.querySelector('.code pre')
  if (!code) continue
  const copy = document.createElement('button')
  copy.textContent = '复制'
  copy.onclick = async () => {
    const lines = [...code.querySelectorAll('.line')]
    const text = lines.length ? lines.map(line => line.textContent).join('\n') : code.innerText
    try {
      await navigator.clipboard.writeText(text)
      copy.textContent = '已复制'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      copy.textContent = '请手动复制'
    }
    setTimeout(() => { copy.textContent = '复制' }, 1800)
  }
  block.append(copy)
}
