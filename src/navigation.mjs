// Run node src/navigation.mjs after changing the menu or shared layout.
import fs from 'node:fs'
import {escape} from '../build.mjs'
const read = file=>fs.readFileSync(file,'utf8')
const site = JSON.parse(read('site.json'))
site.layout = read('src/layout.html')
for (const file of Object.keys(site.pages)) {
  const path = 'src/pages/'+file
  const source = read(path).replace(/^[\s\S]*?<\/header>\s*/, '').replace(/\s*<footer>[\s\S]*$/, '')
  const links = category => Object.entries(site.pages)
    .filter(([,page])=>page.group===category)
    .map(([href,page])=>`<a href="${href}"${file===href?' aria-current="page"':''}>${escape(page.label)}</a>`).join('\n')
  const body = site.layout.replace('{{content}}',()=>source)
    .replaceAll('{{services}}',()=>links('Servicii'))
    .replaceAll('{{products}}',()=>links('Produse'))
  fs.writeFileSync(path,body)
}
