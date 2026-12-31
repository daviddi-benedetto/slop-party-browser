# Measuring on a real Mac
**How it works**
1. `serve.mjs` (this machine only, port 8179) serves the game and slips `page.js` into index.html when the address has `?gpu=1`. The game's files stay untouched.
2. `window.swift` opens a borderless window with Safari's engine. Build once: `mkdir -p .swarm/gpu; swiftc -O tools/gpu/window.swift -o .swarm/gpu/window`. With `front` it lies on top and quits as soon as mouse or keyboard are touched.
3. `ask.mjs` sends a line of JavaScript to that page and prints the answer.
4. GRAPHICS TIME: Safari has no timer for the graphics chip. Freeze the match, draw the same picture n times with `G.engine.render(0)`, then readPixels of one dot, which only returns when everything is drawn. Time / n = ms per picture (`GPU.time`). The time until the last render() returns is the script share of drawing.
5. ONE PART: on / off / on / off, 5 pairs of 10 pictures, median of the differences (`GPU.price`). Always look at the spread.
6. FREEZE: `self.__hold=1` stops the main loop, `self.__frame(1/60)` moves it by hand. Math.random is seeded. Rivals get a dummy brain and are put in place (`GPU.stage`). Zombies guests need `hz.the().step(1/60,zs)` by hand or they have no bodies.
7. SAME PICTURE? `GPU.shot(name)` twice with a control that must differ.
8. MEMORY: `cat.sh PID` for the com.apple.WebKit.WebContent process that was not there before the window opened. Measure DURING play.
9. SMOOTHNESS: `self.__bench(seconds,{map,mode,bots,quality})`: fps, p99, late pictures. Or `index.html?bench=30&map=Suburb&bots=7` by hand.

**Traps**
- A window in the background gets the chip's full speed only for about 2 seconds: use `front`.
- `GPU.size()` is undone when a match loads. Set it once the phase is countdown or play, and look at canvas.width.
- A frozen toy skips its skeleton update: set `rig.moved=true` before every picture, or you measure nothing.
- Memory differs by hundreds of MB between equal runs. One run proves little.
- Nothing else may run beside it. zsh does not split "$V" into words. A pipe into tail hides a crash. `timeout` does not exist on a Mac: `perl -e 'alarm 60; exec @ARGV' node ...`
- Never change one texture twice within one picture: 2 to 4 ms on an M4.
- HUD and DOM layers are not seen by readPixels: compare real play with and without them.

**Switching parts off** (E=G.engine; each function returns its way back)
- AO: `E.ao.enabled=false`. Smoothing: `E.aa=null`.
- Depth of field: `const w=E.dof,b=G.seats[0].focus,k={...b};E.dof='';return()=>{E.dof=w;Object.assign(b,k)}`
- Live shadow map not drawn: `E.q.every=1e9`. At 1024: E.q.live=1024, E.sunLive.shadow.mapSize.set(1024,1024), dispose shadow.map and set it to null, E._slim(E.sunLive,true), shadow.needsUpdate=true
- Things: G.scene.traverse, visible=false for the names 'puppet' (rivals), 'standout' (outlines), 'horde' (guests), /^crowd/; lamps: isPointLight or isSpotLight
- Colour buffers: for E.composer.inputBuffer, E.mid and ...E.fin set texture.format=THREE.RGBFormat and texture.type=THREE.UnsignedInt101111Type, then dispose()
- Shader parts: change the text in THREE.ShaderChunk, dispose() every arena material and set needsUpdate=true, draw twice, measure, change it back
- Savings made on Dec 31 have names: `?old=name,name` in the address brings the old way back (`?old=all`).
