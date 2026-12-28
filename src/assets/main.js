const menu=document.querySelector('nav')
const trigger=document.querySelector('header button')
const lists=[...menu.querySelectorAll('details')]
function closeMenu(){
  trigger.setAttribute('aria-expanded','false')
  menu.classList.remove('open')
  lists.forEach(item=>item.open=false)
}
trigger.onclick=()=>{
  if(menu.classList.contains('open'))closeMenu()
  else{trigger.setAttribute('aria-expanded','true');menu.classList.add('open')}
}
for(const item of lists)item.addEventListener('toggle',()=>{
  if(item.open)lists.forEach(other=>{if(other!==item)other.open=false})
})
document.addEventListener('click',e=>{
  if(!trigger.contains(e.target)&&(!menu.contains(e.target)||e.target.closest('a')))closeMenu()
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(menu.classList.contains('open'))trigger.focus()
    else menu.querySelector('details[open] summary')?.focus()
    closeMenu()
  }
})
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))closeMenu()})
document.documentElement.classList.add('js')

const certificates=document.querySelector('.certificates')
if(certificates && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue
      const photo=entry.target
      reveal.unobserve(photo)
      photo.style.opacity=""
      const bounds=photo.getBoundingClientRect()
      const offset=photo.matches(':nth-child(odd)') ? -bounds.right : innerWidth-bounds.left
      photo.animate([
        {transform:'translateX('+offset+'px)',opacity:0},
        {transform:'translateX(0)',opacity:1}
      ],{duration:950,easing:'cubic-bezier(.22,.7,.25,1)',fill:'backwards'})
    }
  })
  certificates.querySelectorAll('.photo').forEach(photo=>{
    photo.style.opacity='0'
    reveal.observe(photo)
  })
}
