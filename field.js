// Project a bundle of fibers around a trefoil. The still and moving layers
// use the same local frame along the curve, independent of display size.
(() => {
  const sculpture = document.querySelector('.sculpture')
  const canvas = sculpture.querySelector('.filaments')
  const ctx = canvas.getContext('2d')
  const flow = sculpture.querySelector('.flow')
  const pen = flow.getContext('2d')
  const control = document.querySelector('.toggle')
  if (!ctx || !pen) return
  const { sin, cos, PI, hypot, min, max } = Math
  const tau = 2 * PI, steps = 480
  const rx = .17, ry = -.22, rz = -.5
  let seed = 287
  function random() {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  function curve(t) {
    const x = sin(t) + 2 * sin(2*t), y = cos(t) - 2 * cos(2*t), z = 1.55 * sin(3*t)
    const y1 = y*cos(rx) - z*sin(rx), z1 = z*cos(rx) + y*sin(rx)
    const x1 = x*cos(ry) - z1*sin(ry)
    return [x1*cos(rz) - y1*sin(rz), x1*sin(rz) + y1*cos(rz), z1*cos(ry) + x*sin(ry)]
  }
  function frame(t) {
    const [x,y,z] = curve(t)
    const [x1,y1,z1] = curve(t + .0001)
    const dx = x1-x, dy = y1-y, dz = z1-z
    const n = hypot(dx,dy), l = hypot(n,dz)
    const a = dy/n, b = -dx/n
    return {x,y,z,a,b,c:-b*dz/l,d:a*dz/l,e:-n/l,t}
  }
  const path = Array.from({length:steps+1}, (_,i) => frame(tau*i/steps))
  function fiber(u, offset) {
    return path.map(({x,y,z,a,b,c,d,e,t}) => {
      const phi = u + 2*t + .35*sin(3*t)
      const radius = (.69+.285*sin(3*t+.52)) * (1+.2*cos(3*u+2*t)+offset)
      const A = radius*cos(phi), B = .7*radius*sin(phi)
      return [x+a*A+c*B, y+b*A+d*B, z+e*B]
    })
  }

  const trails = []
  function draw() {
    let left = 10, right = -10, top = 10, bottom = -10
    for (let j = 0; j < 48; j++) {
      for (const [x,y] of fiber(j*tau/48, .02)) {
        left = min(x,left)
        top = min(y,top)
        right = max(x,right)
        bottom = max(y,bottom)
      }
    }
    const scale = min(701/(right-left), 639/(bottom-top))
    for (const layer of [pen,ctx]) {
      const ratio = layer.canvas.width / 850
      layer.setTransform(ratio,0,0,ratio,layer.canvas.width/2,layer.canvas.height/2)
      layer.translate(-scale*(left+right)/2, -scale*(top+bottom)/2)
      layer.scale(scale,scale)
      layer.globalCompositeOperation = 'lighter'
    }
    for (let i = 0; i < 470; i++) {
      const pts = fiber(i*tau/470, random()**9*.265)
      if (i%10 === 0) trails.push(pts)
      const r = random()
      ctx.lineWidth = (r < .8 ? .56 : .92) / scale
      ctx.strokeStyle = ctx.fillStyle = r>.92 ? '#ff9986' : r>.76 ? '#ff1809' : '#ff001c'
      const brightness = (.055+.82*r*r)*(i%7===0 ? 1.6 : 1)
      for (let k=0; k<steps; k+=12) {
        const level = pts[k+6][2]
        ctx.globalAlpha = min(1,brightness*(.006+.994*max(0,min(1,.37+level*.29))**2.8))
        ctx.beginPath()
        for (let j=k; j<=k+12; j++) ctx.lineTo(pts[j][0],pts[j][1])
        ctx.stroke()
      }
      for (let j=0; j<steps; j+=2) {
        const [x,y,z] = pts[j]
        const size = (.55 + random()**6*1.9)/scale
        ctx.globalAlpha = (.07+.43*random())*min(1,.4+z*.17)
        const scatter = random()<.42 ? 0 : 1.95*random()**3
        ctx.fillRect(x+scatter*(random()-.5), y+scatter*(random()-.5),size,size)
      }
    }
    // Diffuse the accumulated light at two different scales.
    ctx.resetTransform()
    for (const blur of ('filter' in ctx ? [15,56] : [])) {
      ctx.globalAlpha = .52
      ctx.filter = 'blur('+blur+'px)'
      ctx.drawImage(canvas,0,0)
    }
    ctx.filter = 'none'
    for (let i=0; i<2700; i++) {
      const x = random()*canvas.width, y = random()*canvas.height
      const size = 1+random()**12*4.9
      ctx.fillStyle = random()<.9 ? '#ff1826' : '#ffad94'
      ctx.globalAlpha = random()**2*.67
      if (size>4.6) {
        ctx.shadowColor = '#ff0025'
        ctx.shadowBlur = 15
        ctx.beginPath()
        ctx.arc(x,y,size/2,0,tau)
        ctx.fill()
        ctx.shadowBlur = 0
      } else ctx.fillRect(x,y,size,size)
    }
    return scale
  }
  const scale = draw()
  const sparks = Array.from({length:950}, (_,i) => ({
    points:trails[i%trails.length], start:random()*steps,
    speed: .013+random()*.025, radius: (.8+random()**4*1.7)/scale
  }))
  // Light follows the pointer along nearby strands, with a slow falloff.
  const pointer = {x:0, y:0, target:0, strength:0}
  const map = pen.getTransform().inverse()
  sculpture.addEventListener('pointermove', event => {
    if (paused || event.pointerType !== 'mouse') return
    const p = map.transformPoint({
      x: event.offsetX*flow.width/flow.clientWidth,
      y: event.offsetY*flow.height/flow.clientHeight
    })
    pointer.x = p.x
    pointer.y = p.y
    pointer.target = 1
  })
  sculpture.addEventListener('pointerleave', () => { pointer.target = 0 })
  function animate(time) {
    pen.clearRect(-12,-12,24,24)
    pointer.strength += (pointer.target-pointer.strength)*.14
    if (pointer.strength > .005) {
      const {x,y,strength} = pointer
      const light = pen.createRadialGradient(x,y,0,x,y,1.5)
      light.addColorStop(0,'#ff404030')
      light.addColorStop(1,'#ff122000')
      pen.globalAlpha = strength
      pen.fillStyle = light
      pen.fillRect(x-1.5,y-1.5,3,3)
    }
    pen.lineWidth = 1.1/scale
    pen.strokeStyle = '#ff8c73'
    for (const {points,start,speed,radius} of sparks) {
      const t = (start+time*speed)%steps
      const i = Math.floor(t)
      const [x,y,z] = points[i], [x1,y1] = points[i+1]
      const level = min(1,max(0,.55+z*.23))
      const dx = x - pointer.x, dy = y - pointer.y
      const near = pointer.strength*max(0,1-(dx*dx+dy*dy)*.4)
      if (radius*scale > 2 || near > .1) {
        pen.globalAlpha = level*(.27+.7*near)
        pen.beginPath()
        pen.moveTo(x+(x1-x)*(t-i),y+(y1-y)*(t-i))
        for (let j=0; j<=1+6*near; j++) {
          const point = points[(i-j+steps)%steps]
          pen.lineTo(point[0],point[1])
        }
        pen.stroke()
      }
      pen.globalAlpha = level
      pen.fillStyle = radius*scale>1.8 ? '#fff0de' : '#ff5947'
      pen.fillRect(x+(x1-x)*(t-i),y+(y1-y)*(t-i),radius,radius)
    }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches, visible = false, request, last = 0, elapsed = 0
  function tick(now) {
    if (now-last >= 32) {
      elapsed += min(60,now-last)
      last = now
      animate(elapsed)
    }
    request = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(request)
    if (visible && !paused && !document.hidden) request = requestAnimationFrame(tick)
    control.classList.toggle('paused', paused)
    control.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation')
    sculpture.classList.toggle('moving', visible && !paused && !document.hidden)
  }
  control.hidden = false
  control.addEventListener('click', () => {paused = !paused; sync()})
  reduced.addEventListener('change', () => {paused = reduced.matches; sync()})
  document.addEventListener('visibilitychange', sync)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(sculpture)
  animate(0)
  sync()
})()
