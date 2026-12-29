import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, domainToASCII } from 'node:url'

export function domainOf(input) {
  const raw = String(input ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/$/, '')
  if (!/^[\p{L}\p{N}.-]+$/u.test(raw)) throw Error('Scrie domeniul fără cale sau port.')
  const host = domainToASCII(raw).toLowerCase()
  if (host.length > 253 || !/^[a-z]/.test(host.split('.').at(-1)) || !host.includes('.') ||
      host.split('.').some(s => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s))) {
    throw Error('Domeniu invalid. Exemplu: atelier.ro')
  }
  return host
}
export const escape = s => String(s).replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c])
const read = file => fs.readFileSync(file, 'utf8')
function write(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive:true})
  if (!fs.existsSync(file) || read(file) !== value) fs.writeFileSync(file, value)
}
function files(base, dir='') {
  return fs.readdirSync(path.join(base, dir), {withFileTypes:true}).flatMap(entry => {
    const name = path.join(dir, entry.name)
    if (entry.name.startsWith('.')) return []
    if (entry.isDirectory()) return files(base, name)
    if (!entry.isFile()) throw Error('Fișier nesuportat: ' + name)
    return [name]
  }).sort()
}
const cleanText = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g,' ').trim()
  .replace(/&(amp|quot|lt|gt|#39|nbsp);/g, (_,e) =>
    ({amp:'&',quot:'"',lt:'<',gt:'>','#39':"'",nbsp:' '})[e])
const elementText = (html,tag) => cleanText(html.match(new RegExp(
  '<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>','i'))?.[1] || '')
function render(site, file, source, assets) {
  const root = '../'.repeat(file.split('/').length-1) || './'
  const meta = site.pages?.[file] || {}
  const body = source.replaceAll('{{name}}', ()=>escape(site.name))
    .replaceAll('{{domain}}', site.domain || '').replaceAll('{{root}}', root)
  const heading = elementText(body, 'h1')
  if (!heading) throw Error('Lipsește h1 în ' + file)
  const title = file==='index.html' ? site.name : (meta.label || heading)+' — '+site.name
  const e=escape
  const font = site.font ? 'https://fonts.googleapis.com/css2?family='+
    encodeURIComponent(site.font).replaceAll('%20','+')+':wght@'+Number(site.weight)+'&display=swap' : ''
  return `<!doctype html>
<html lang="${e(site.lang)}">
<head>
  <meta charset="utf-8">
  ${assets.includes('logo.svg') ? `<link rel="icon" type="image/svg+xml" href="${root}assets/logo.svg">` : ''}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(title)}</title>
  ${font ? `<link rel="stylesheet" href="${e(font)}" media="print" onload="this.media='all'">` : ''}
  <link rel="stylesheet" href="${root}assets/style.css">
  <script defer src="${root}assets/main.js"></script>
</head>
<body>
${body.trim()}
</body>
</html>
`
}

export function build(dir) {
  const site = JSON.parse(read(path.join(dir,'site.json')))
  if (site.domain) site.domain = domainOf(site.domain)
  if (!site.name?.trim()) throw Error('Lipsește numele site-ului.')
  const pages = path.join(dir,'src/pages'), assets = path.join(dir,'src/assets')
  const list = files(assets)
  for (const required of ['style.css','main.js']) {
    if (!list.includes(required)) throw Error('Lipsește '+required)
  }
  const sources = files(pages).filter(f=>f.endsWith('.html'))
  if (!sources.includes('index.html')) throw Error('Lipsește src/pages/index.html.')
  const output = new Map()
  for (const file of sources) output.set(file,render(site,file,read(path.join(pages,file)),list))
  if (site.domain) output.set('CNAME',site.domain+'\n')
  output.set('.nojekyll','')
  const dist = path.join(dir,'dist')
  const staging = fs.mkdtempSync(path.join(dir,'.build-'))
  try {
    for (const [file,content] of output) write(path.join(staging,file),content)
    for (const file of list) {
      const dest = path.join(staging,'assets',file)
      fs.mkdirSync(path.dirname(dest),{recursive:true})
      fs.copyFileSync(path.join(assets,file),dest)
    }
    const backup = staging+'-old'
    const hadDist = fs.existsSync(dist)
    if (hadDist) fs.renameSync(dist,backup)
    try { fs.renameSync(staging,dist) }
    catch (error) {
      if (hadDist) fs.renameSync(backup,dist)
      throw error
    }
    if (hadDist) fs.rmSync(backup,{recursive:true,force:true})
    if (site.domain) write(path.join(dir,'CNAME'),site.domain+'\n')
  } finally { fs.rmSync(staging,{recursive:true,force:true}) }
  return dist
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  console.log('Site actualizat:',build(path.dirname(fileURLToPath(import.meta.url))))
}
