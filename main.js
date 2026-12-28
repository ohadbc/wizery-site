const menu = document.querySelector('.menu')
const nav = document.querySelector('nav')
const links = [...nav.querySelectorAll('a')]
menu.hidden = false
function setMenu(open) {
  menu.setAttribute('aria-expanded', open)
  nav.classList.toggle('open', open)
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')))
function closeOutside(event) {
  if (nav.classList.contains('open') && !menu.contains(event.target) && !nav.contains(event.target)) setMenu(false)
}
document.addEventListener('click', closeOutside)
document.addEventListener('focusin', closeOutside)
nav.addEventListener('click', () => setMenu(false))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})

const sections = [...links.map(link => document.querySelector(link.hash)), document.querySelector('#contact')]
function updateLocation() {
  const active = sections.findLast(section => section.getBoundingClientRect().top < innerHeight * .35)
  if (active === updateLocation.current) return
  updateLocation.current = active
  for (const link of links) {
    if (active?.id === link.hash.slice(1)) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', updateLocation, { passive: true })
window.addEventListener('resize', updateLocation)
updateLocation()

const stories = document.querySelector('.stories')
const quotes = [...stories.querySelectorAll('figure')]
const controls = document.querySelector('.controls')
const counter = controls.querySelector('.number')
let current = 0
function showQuote(index) {
  current = (index + quotes.length) % quotes.length
  quotes.forEach((quote, i) => { quote.hidden = current !== i })
  counter.textContent = String(current + 1).padStart(2, '0')
}
controls.hidden = false
controls.children[0].addEventListener('click', () => showQuote(current - 1))
controls.children[1].addEventListener('click', () => showQuote(current + 1))
showQuote(0)

