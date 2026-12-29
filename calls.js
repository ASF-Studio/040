/* مكالمات 404: اختيار الروبوت، وجه ثلاثي الأبعاد بتعابير، وصوت من السيرفر */
(() => {
  // لإضافة روبوت: سطر هنا + سطر بنفس المفتاح في voice404
  const ROBOTS = [
    { id: 'osama', name: 'أسامة', logo: 'ASF', model: 'man.glb', face: 'man-face.jpg', bg: 'man-bg.jpg' },
  ];
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0';

  const css = document.createElement('style');
  css.textContent = `
  .vc{position:fixed;inset:0;z-index:1000;background:#0b100e;color:#fff;display:flex;flex-direction:column;align-items:center}
  .vc[hidden]{display:none}
  #vcPick{justify-content:center;gap:28px;background:#0b100ef2}
  #vcPick .list{display:flex;flex-wrap:wrap;justify-content:center;gap:22px}
  #vcPick .bot{background:none;border:0;color:#fff;font:inherit;display:grid;gap:8px;justify-items:center}
  #vcPick img{width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid #2ee59d;background:#24302b}
  .vc button{cursor:pointer;font:inherit}
  .vc .btn{border:0;border-radius:30px;padding:13px 28px;background:#26322d;color:#fff}
  .vc .end{background:#e5484d}
  #vcCall canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
  #vcCall .top,#vcCall .foot{position:relative;width:100%;text-align:center;padding:14px;text-shadow:0 1px 6px #000}
  #vcCall .top{padding-top:max(14px,env(safe-area-inset-top))}
  #vcCall .foot{margin-top:auto;padding-bottom:max(20px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#000b)}
  #vcCall .foot p{min-height:3em;margin:0 auto 12px;max-width:34em}
  #vcCall .row{display:flex;gap:12px;justify-content:center}
  #vcBtn{margin-inline-start:auto}`;
  document.head.append(css);

  document.body.insertAdjacentHTML('beforeend', `
  <div class="vc" id="vcPick" hidden dir="rtl" role="dialog" aria-label="اختر من تكلم">
    <h2>مين تبي تكلم؟</h2><div class="list"></div><small>المجسم: Avatar SDK (للاستخدام غير التجاري)</small><button class="btn" data-x>إلغاء</button>
  </div>
  <div class="vc" id="vcCall" hidden dir="rtl" role="dialog" aria-label="مكالمة">
    <canvas></canvas>
    <div class="top"><b id="vcName"></b><div id="vcState" role="status"></div></div>
    <div class="foot"><p id="vcText"></p><div class="row">
      <button class="btn" id="vcMute">كتم المايك</button><button class="btn end" id="vcEnd">إنهاء</button>
    </div></div>
  </div>`);

  const el = id => document.getElementById(id);
  const pick = el('vcPick'), screen = el('vcCall'), canvas = screen.querySelector('canvas');

  // زر الاتصال فوق الدردشة
  const open = document.createElement('button');
  open.id = 'vcBtn'; open.className = 'sq'; open.ariaLabel = open.title = 'مكالمة';
  open.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.4.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.7 21 3 13.3 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.4 0 .8-.2 1z"/></svg>';
  document.querySelector('main header, header').append(open);
  open.onclick = () => { window.hush?.(); pick.hidden = false; };
  pick.querySelector('[data-x]').onclick = () => pick.hidden = true;

  for (const r of ROBOTS) {
    const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
    b.className = 'bot'; img.src = r.face; img.alt = ''; name.textContent = r.name;
    b.append(img, name); b.onclick = () => start(r);
    pick.querySelector('.list').append(b);
  }

  let call = null; // كل ما يخص المكالمة الحالية

  async function start(robot) {
    pick.hidden = true; screen.hidden = false;
    el('vcName').textContent = robot.name; el('vcText').textContent = '';
    el('vcMute').textContent = 'كتم المايك';
    // لازم ينشأ مع ضغطة المستخدم عشان يشتغل الصوت في آيفون
    const audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const c = call = { robot, audio, history: [], mood: 'neutral', busy: true, muted: false, level: 0, abort: new AbortController() };
    state('أتصل…');
    try {
      c.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch { if (c === call) state('اسمح بالمايك ثم أعد المكالمة'); return; }
    if (c !== call) return c.stream.getTracks().forEach(t => t.stop());
    try { await avatar(c); }
    catch (e) { console.error('avatar', e); el('vcText').textContent = 'ما تحمل الوجه، المكالمة شغالة بالصوت'; }
    if (c !== call) return;
    listen(c);
    c.busy = false; state('أسمعك…');
  }

  function end() {
    const c = call; call = null; screen.hidden = true;
    if (!c) return;
    c.abort.abort();
    c.stream?.getTracks().forEach(t => t.stop());
    cancelAnimationFrame(c.frame);
    c.dispose?.();
    c.audio.close();
  }
  el('vcEnd').onclick = end;
  el('vcMute').onclick = () => {
    if (!call) return;
    call.muted = !call.muted;
    el('vcMute').textContent = call.muted ? 'تشغيل المايك' : 'كتم المايك';
  };
  canvas.onclick = () => call?.source?.stop(); // لمس الوجه يقاطع الكلام
  const state = t => el('vcState').textContent = t;

  /* ---------- المايك: يعرف متى تبدأ ومتى تسكت ---------- */
  function listen(c) {
    const src = c.audio.createMediaStreamSource(c.stream), node = c.audio.createScriptProcessor(2048, 1, 1);
    const step = 2048 / c.audio.sampleRate;
    let chunks = [], before = [], talking = false, quiet = 0, loud = 0, floor = 0.01;
    node.onaudioprocess = e => {
      if (c !== call) return;
      if (c.busy || c.muted) { chunks = []; before = []; talking = false; loud = 0; return; }
      const data = new Float32Array(e.inputBuffer.getChannelData(0));
      const rms = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length);
      const voice = rms > Math.max(0.015, floor * 3);
      if (!talking) {
        before.push(data); if (before.length > 6) before.shift();
        if (voice) loud++; else { loud = 0; floor = floor * 0.95 + rms * 0.05; }
        if (loud >= 3) { talking = true; chunks = [...before]; quiet = 0; }
        return;
      }
      chunks.push(data);
      quiet = voice ? 0 : quiet + step;
      if (quiet > 0.9 || chunks.length * step > 15) {
        const clip = wav(chunks, c.audio.sampleRate);
        talking = false; chunks = []; before = []; loud = 0;
        answer(c, clip);
      }
    };
    src.connect(node); node.connect(c.audio.destination);
    c.mic = [src, node];
  }

  // WAV 16kHz يشتغل من أي متصفح
  function wav(chunks, rate) {
    const all = new Float32Array(chunks.length * chunks[0].length);
    chunks.forEach((x, i) => all.set(x, i * x.length));
    const ratio = rate / 16000, n = Math.floor(all.length / ratio);
    const view = new DataView(new ArrayBuffer(44 + n * 2));
    const text = (at, s) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
    text(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, 16000, true); view.setUint32(28, 32000, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const from = Math.floor(i * ratio), to = Math.floor((i + 1) * ratio);
      let sum = 0; for (let j = from; j < to; j++) sum += all[j];
      view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (to - from))) * 32767, true);
    }
    const bytes = new Uint8Array(view.buffer);
    let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(bin);
  }

  async function answer(c, clip) {
    c.busy = true; state('يفكر…');
    try {
      const { data: { session } } = await db.auth.getSession();
      const res = await fetch(`${URL_DB}/functions/v1/voice404`, {
        method: 'POST', signal: AbortSignal.any ? AbortSignal.any([c.abort.signal, AbortSignal.timeout(45000)]) : c.abort.signal,
        headers: { apikey: KEY, Authorization: 'Bearer ' + session?.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ robot: c.robot.id, audio: clip, history: c.history }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'ما قدرت أرد');
      if (c !== call) return;
      if (out.heard) {
        c.history = [...c.history, { role: 'user', text: out.heard }, { role: 'model', text: out.reply }].slice(-10);
        c.mood = out.mood;
        el('vcText').textContent = out.reply;
        if (out.audio) { state('يتكلم…'); await speak(c, out.audio); }
      }
    } catch (e) {
      if (c === call) el('vcText').textContent = e.message;
    }
    if (c === call) { c.busy = false; state('أسمعك…'); }
  }

  async function speak(c, b64) {
    await c.audio.resume();
    const bytes = Uint8Array.from(atob(b64), x => x.charCodeAt(0));
    const buffer = await c.audio.decodeAudioData(bytes.buffer);
    if (c !== call) return;
    const source = c.source = c.audio.createBufferSource(), meter = c.audio.createAnalyser();
    meter.fftSize = 512; source.buffer = buffer;
    source.connect(meter); meter.connect(c.audio.destination);
    const samples = new Float32Array(meter.fftSize);
    c.measure = () => {
      meter.getFloatTimeDomainData(samples);
      return Math.min(1, Math.sqrt(samples.reduce((s, v) => s + v * v, 0) / samples.length) * 6);
    };
    await new Promise(done => { source.onended = done; source.start(); });
    c.measure = null; c.source = null;
  }

  /* ---------- الوجه ---------- */
  const MOODS = {
    neutral: { mouthSmileLeft: .12, mouthSmileRight: .12 },
    happy: { mouthSmileLeft: .55, mouthSmileRight: .55, cheekSquintLeft: .35, cheekSquintRight: .35, eyeSquintLeft: .2, eyeSquintRight: .2 },
    sad: { mouthFrownLeft: .4, mouthFrownRight: .4, browInnerUp: .55 },
    surprised: { browInnerUp: .6, browOuterUpLeft: .5, browOuterUpRight: .5, eyeWideLeft: .45, eyeWideRight: .45 },
    serious: { browDownLeft: .35, browDownRight: .35, mouthPressLeft: .2, mouthPressRight: .2 },
  };

  async function avatar(c) {
    const [THREE, { GLTFLoader }, { RoomEnvironment }, { DecalGeometry }] = await Promise.all([
      import(CDN + '/+esm'),
      import(CDN + '/examples/jsm/loaders/GLTFLoader.js/+esm'),
      import(CDN + '/examples/jsm/environments/RoomEnvironment.js/+esm'),
      import(CDN + '/examples/jsm/geometries/DecalGeometry.js/+esm'),
    ]);
    const loader = new GLTFLoader(); // يقبل الاسم حتى لو انضاف له (1) وقت التنزيل
    const gltf = await loader.loadAsync(c.robot.model).catch(() => loader.loadAsync(c.robot.model.replace('.glb', ' (1).glb')));
    if (c !== call) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .05, 50);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
    scene.environmentIntensity = .55;
    const sun = new THREE.DirectionalLight(0xfff1e0, 1.6); sun.position.set(1, 2, 2); scene.add(sun);
    const rim = new THREE.DirectionalLight(0x9ec5ff, 1.2); rim.position.set(-2, 2, -1); scene.add(rim);
    scene.add(gltf.scene);

    const bg = await new THREE.TextureLoader().loadAsync(c.robot.bg).catch(() => new THREE.CanvasTexture(room()));
    bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg;

    const faces = [], bones = {};
    gltf.scene.traverse(o => {
      if (o.morphTargetDictionary) faces.push(o);
      if (o.isBone) bones[o.name] = o;
      o.frustumCulled = false;
    });
    // ينزل الذراعين من وضعية T
    for (const [name, side] of [['LeftArm', 1], ['RightArm', -1]]) {
      const arm = bones[name], next = arm?.children.find(x => x.isBone);
      if (!next) continue;
      gltf.scene.updateMatrixWorld(true);
      const a = arm.getWorldPosition(new THREE.Vector3()), b = next.getWorldPosition(new THREE.Vector3());
      const turn = new THREE.Quaternion().setFromUnitVectors(b.sub(a).normalize(), new THREE.Vector3(.25 * side, -1, 0).normalize());
      const world = turn.multiply(arm.getWorldQuaternion(new THREE.Quaternion()));
      arm.quaternion.copy(arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
    }
    gltf.scene.updateMatrixWorld(true);
    const head = bones.Head.getWorldPosition(new THREE.Vector3());
    const rest = bones.Head.rotation.clone();

    // شعار على صدر القميص، يلتصق بالقماش
    const shirt = gltf.scene.getObjectByName('outfit_top');
    if (shirt && c.robot.logo) {
      shirt.material.map = null; shirt.material.color.set('#18211e'); shirt.material.needsUpdate = true; // قميص غامق سادة
      const at = new THREE.Vector3(head.x, head.y - .27, head.z + 1);
      const hit = new THREE.Raycaster(at, new THREE.Vector3(0, 0, -1)).intersectObject(shirt, true)[0];
      if (hit) {
        const k = document.createElement('canvas'); k.width = 512; k.height = 256;
        const g = k.getContext('2d');
        g.font = '900 190px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 14; g.strokeStyle = '#0b100e'; g.strokeText(c.robot.logo, 256, 134);
        g.fillStyle = '#2ee59d'; g.fillText(c.robot.logo, 256, 134);
        const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace;
        const mesh = new THREE.Mesh(
          new DecalGeometry(hit.object, hit.point, new THREE.Euler(), new THREE.Vector3(.17, .085, .12)),
          new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
        scene.add(mesh);
      }
    }

    const current = {};
    const set = (name, goal, speed) => {
      const v = current[name] = (current[name] || 0) + (goal - (current[name] || 0)) * speed;
      for (const m of faces) { const i = m.morphTargetDictionary[name]; if (i !== undefined) m.morphTargetInfluences[i] = v; }
    };
    const names = [...new Set(Object.values(MOODS).flatMap(Object.keys))];
    let t = 0, last = performance.now(), blinkAt = 2, lookAt = 1, lx = 0, ly = 0, w = 0, h = 0;
    const draw = now => {
      if (c !== call) return;
      c.frame = requestAnimationFrame(draw);
      const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
      if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
        w = canvas.clientWidth; h = canvas.clientHeight;
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
        const dist = w / h < .8 ? 1.75 : 1.5;
        camera.position.set(head.x, head.y - .02, head.z + dist);
        camera.lookAt(head.x, head.y - .11, head.z);
        // الخلفية تغطي الشاشة بدون تمطيط
        const ratio = (bg.image.width / bg.image.height) / (w / h);
        bg.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
        bg.offset.set((1 - bg.repeat.x) / 2, (1 - bg.repeat.y) / 2);
      }
      const k = 1 - Math.exp(-dt * 8);
      for (const n of names) set(n, MOODS[c.mood]?.[n] || 0, k);
      const open = c.measure ? c.measure() : 0;
      c.level += (open - c.level) * (1 - Math.exp(-dt * 25));
      set('jawOpen', c.level * .38, 1);
      set('viseme_aa', c.level * .45, 1);
      set('viseme_O', c.level * Math.max(0, Math.sin(t * 9)) * .5, 1);
      set('viseme_E', c.level * Math.max(0, Math.sin(t * 7 + 2)) * .4, 1);
      if (t > blinkAt + .16) blinkAt = t + 2 + Math.random() * 3;
      const blink = t > blinkAt ? 1 : 0;
      set('eyeBlinkLeft', blink, .6); set('eyeBlinkRight', blink, .6);
      if (t > lookAt) { lookAt = t + 1 + Math.random() * 2; lx = (Math.random() - .5) * .3; ly = (Math.random() - .5) * .15; }
      const thinking = c.busy && !c.measure;
      set('eyeLookOutLeft', Math.max(0, lx), k); set('eyeLookInRight', Math.max(0, lx), k);
      set('eyeLookInLeft', Math.max(0, -lx), k); set('eyeLookOutRight', Math.max(0, -lx), k);
      set('eyeLookUpLeft', thinking ? .35 : Math.max(0, ly), k); set('eyeLookUpRight', thinking ? .35 : Math.max(0, ly), k);
      bones.Head.rotation.x = rest.x + Math.sin(t * .9) * .012 + c.level * .04;
      bones.Head.rotation.y = rest.y + Math.sin(t * .55) * .035;
      bones.Head.rotation.z = rest.z + Math.sin(t * .4) * .015;
      renderer.render(scene, camera);
    };
    c.dispose = () => {
      scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { Object.values(m).forEach(v => v?.isTexture && v.dispose()); m.dispose(); }); });
      bg.dispose(); pmrem.dispose(); renderer.dispose();
    };
    c.frame = requestAnimationFrame(draw);
  }

  // خلفية احتياطية: مكتب بإضاءة دافية ومموهة (ضع man-bg.jpg لصورة حقيقية)
  function room() {
    const k = document.createElement('canvas'); k.width = 1024; k.height = 1024;
    const g = k.getContext('2d');
    const wall = g.createLinearGradient(0, 0, 1024, 1024); wall.addColorStop(0, '#4a4038'); wall.addColorStop(1, '#171513');
    g.fillStyle = wall; g.fillRect(0, 0, 1024, 1024);
    g.filter = 'blur(14px)';
    g.fillStyle = '#b8cbe0'; g.fillRect(40, 90, 270, 520);
    g.fillStyle = '#3a3029'; g.fillRect(165, 90, 16, 520); g.fillRect(40, 340, 270, 16);
    for (let y = 230; y < 800; y += 170) {
      g.fillStyle = '#2b1f17'; g.fillRect(690, y, 320, 22);
      for (let x = 705, i = 0; x < 990; x += 34, i++) {
        g.fillStyle = ['#7a3b32', '#2f4f57', '#9a7b4f', '#43523a'][(i + y) % 4];
        const high = 80 + (i * 37 % 50); g.fillRect(x, y - high, 26, high);
      }
    }
    for (const [x, y, r] of [[610, 210, 70], [380, 160, 28], [930, 110, 36]]) {
      const glow = g.createRadialGradient(x, y, 0, x, y, r * 2.5);
      glow.addColorStop(0, '#ffdca0'); glow.addColorStop(1, '#ffdca000');
      g.fillStyle = glow; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    return k;
  }
})();
