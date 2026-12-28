import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, domainToASCII } from 'node:url'
import { createHash } from 'node:crypto'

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
const encodePath = file => file.split('/').map(encodeURIComponent).join('/')
const sha = data => createHash('sha256').update(data).digest('hex')

function publicBase(site) {
  if (site.domain) return 'https://'+site.domain+'/'
  if (!site.pagesUrl) return ''
  const url = new URL(site.pagesUrl)
  if (url.protocol!=='https:' || url.username || url.password || url.search || url.hash)
    throw Error('pagesUrl trebuie să fie o adresă HTTPS fără parametri.')
  return url.href.replace(/\/*$/, '/')
}

function llms(site, pages) {
  const clean = text=>text.replace(/\s+/g,' ').trim()
  const home=pages.find(page=>page.file==='index.html')
  const lines=['# '+clean(site.name)]
  if (home) lines.push('', '> '+clean(home.desc))
  const groups=new Map()
  for (const page of pages) {
    const meta=site.pages?.[page.file] || {}
    const group=clean(meta.group || site.name)
    if (!groups.has(group)) groups.set(group,[])
    const label=clean(meta.label || page.heading).replace(/([\\[\]])/g,'\\$1')
    const link=(page.url || './'+encodePath(page.file)).replaceAll('(','%28').replaceAll(')','%29')
    groups.get(group).push('- ['+label+']('+link+'): '+clean(page.desc))
  }
  for(const [name,links] of groups) lines.push('', '## '+name,'',...links)
  return lines.join('\n')+'\n'
}

function render(site, file, source, assets) {
  const root = '../'.repeat(file.split('/').length-1) || './'
  const url = site.base ? site.base + encodePath(file.replace(/(^|\/)index\.html$/, '$1')) : undefined
  const meta = site.pages?.[file] || {}
  const body = source.replaceAll('{{name}}', ()=>escape(site.name))
    .replaceAll('{{domain}}', site.domain || '').replaceAll('{{root}}', root)
  const heading = elementText(body, 'h1')
  if (!heading) throw Error('Lipsește h1 în ' + file)
  const title = meta.title || (heading === site.name ? heading : heading+' — '+site.name)
  const desc = meta.description || elementText(body, 'p').slice(0, 170) ||
    [heading, site.domain].filter(Boolean).join(' · ')
  const image = meta.image || site.image
  if (image && !assets.includes(image)) throw Error('Imagine socială inexistentă: '+image)
  const social = image && site.base ? site.base+'assets/'+encodePath(image) : ''
  const home=file==='index.html'
  const publisher=site.business ? {...site.business, url:site.base || undefined,
    '@id':site.base ? site.base+'#business' : undefined} : undefined
  const website={'@type':'WebSite',name:site.name,url:site.base || undefined,
    '@id':site.base ? site.base+'#website' : undefined}
  const schema = JSON.stringify({'@context':'https://schema.org',
    ...(home ? website : {'@type':meta.pageType || 'WebPage',isPartOf:website}),
    name:home ? site.name : title, headline:title, description:desc, url, inLanguage:site.lang,
    publisher, image:social || undefined,
    mainEntity:meta.service ? {'@type':'Service',name:meta.label || heading,description:desc,
      provider:publisher?.['@id'] ? {'@id':publisher['@id']} : publisher} : undefined,
    breadcrumb:!home && url ? {'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:site.name,item:site.base},
      {'@type':'ListItem',position:2,name:meta.label || heading,item:url}]} : undefined})
    .replaceAll('<','\\u003c')
  const e = escape
  const font = site.font ? 'https://fonts.googleapis.com/css2?family='+
    encodeURIComponent(site.font).replaceAll('%20','+')+':wght@'+Number(site.weight)+'&display=swap' : ''
  return {url, heading, desc, index:!!url && meta.index !== false, html:`<!doctype html>
<html lang="${e(site.lang)}">
<head>
  <meta charset="utf-8">
  ${assets.includes('logo.svg') ? `<link rel="icon" type="image/svg+xml" href="${root}assets/logo.svg">` : ''}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(title)}</title>
  <meta name="description" content="${e(desc)}">
  <meta name="robots" content="${!url || meta.index === false ? 'noindex' : 'index'},follow">
  ${url ? `<link rel="canonical" href="${e(url)}">` : ''}
  ${site.locale ? `<meta property="og:locale" content="${e(site.locale)}">` : ''}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${e(site.name)}">
  <meta property="og:title" content="${e(title)}">
  <meta property="og:description" content="${e(desc)}">
  ${url ? `<meta property="og:url" content="${e(url)}">` : ''}
  ${social ? `<meta property="og:image" content="${e(social)}">` : ''}
  ${social ? `<meta property="og:image:alt" content="${e(meta.imageAlt || site.imageAlt || title)}">
  <meta name="twitter:image:alt" content="${e(meta.imageAlt || site.imageAlt || title)}">` : ''}
  <meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
  <meta name="twitter:title" content="${e(title)}">
  <meta name="twitter:description" content="${e(desc)}">
  ${social ? `<meta name="twitter:image" content="${e(social)}">` : ''}
  <script type="application/ld+json">${schema}</script>
  ${font ? `<link rel="stylesheet" href="${e(font)}" media="print" onload="this.media='all'">` : ''}
  <link rel="stylesheet" href="${root}assets/style.css">
  <script defer src="${root}assets/main.js"></script>
</head>
<body>
${body.trim()}
</body>
</html>
`}
}

export function build(dir) {
  const site = JSON.parse(read(path.join(dir,'site.json')))
  if (site.domain) site.domain = domainOf(site.domain)
  if (!site.name?.trim()) throw Error('Lipsește numele site-ului.')
  site.base=publicBase(site)
  const pages = path.join(dir,'src/pages'), assets = path.join(dir,'src/assets')
  const list = files(assets)
  for (const required of ['style.css','main.js']) {
    if (!list.includes(required)) throw Error('Lipsește '+required)
  }
  const sources = files(pages).filter(f=>f.endsWith('.html'))
  if (!sources.includes('index.html')) throw Error('Lipsește src/pages/index.html.')
  const stateFile = path.join(dir,'.seo.json')
  const previous = fs.existsSync(stateFile) ? JSON.parse(read(stateFile)) : {}
  const next = {}, entries = [], directory = [], output = new Map()
  const hashes = new Map(list.map(f=>[f,sha(fs.readFileSync(path.join(assets,f)))]))
  for (const file of sources) {
    const {url,html,index,heading,desc} = render(site,file,read(path.join(pages,file)),list)
    const used = [...hashes].filter(([name])=>html.includes('assets/'+name) || html.includes('assets/'+encodePath(name)))
    const hash = sha(html+JSON.stringify(used))
    const date = previous[file]?.hash === hash ? previous[file].date : new Date().toISOString()
    next[file] = {hash,date}
    output.set(file,html)
    if (site.pages?.[file]?.index !== false) directory.push({file,url,heading,desc})
    if (index) entries.push(`  <url><loc>${escape(url)}</loc><lastmod>${date}</lastmod></url>`)
  }
  if (site.domain) output.set('CNAME',site.domain+'\n')
  output.set('.nojekyll','')
  output.set('llms.txt',llms(site,directory))
  output.set('robots.txt',site.base ? `User-agent: *\nAllow: /\nSitemap: ${site.base}sitemap.xml\n` : 'User-agent: *\nDisallow: /\n')
  if (site.base) output.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`)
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
    write(stateFile,JSON.stringify(next,null,2)+'\n')
  } finally { fs.rmSync(staging,{recursive:true,force:true}) }
  return dist
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  console.log('Site și SEO actualizate:',build(path.dirname(fileURLToPath(import.meta.url))))
}
