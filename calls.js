/* مكالمات 404: اختيار الروبوت، وجه ثلاثي الأبعاد بتعابير، وصوت من السيرفر */
(() => {
  // لإضافة روبوت: سطر هنا + سطر بنفس المفتاح في voice404
  const ROBOTS = [
    { id: 'osama', name: 'أسامة', logo: 'ASF', model: 'man.glb', face: 'man-face.jpg', bg: 'room.hdr', turn: 1.95 },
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
  const pick = el('vcPick'), screen = el('vcCall');
  let canvas = screen.querySelector('canvas');

  // زر الاتصال فوق الدردشة
  const open = document.createElement('button');
  open.id = 'vcBtn'; open.className = 'sq'; open.ariaLabel = open.title = 'مكالمة';
  open.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.4.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.7 21 3 13.3 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.4 0 .8-.2 1z"/></svg>';
  document.querySelector('main header, header').append(open);
  open.onclick = () => { window.hush?.(); pick.hidden = false; ROBOTS.forEach(preload); }; // يبدأ التحميل قبل ما تختار
  pick.querySelector('[data-x]').onclick = () => pick.hidden = true;

  for (const r of ROBOTS) {
    const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
    b.className = 'bot'; img.src = r.face; img.alt = ''; name.textContent = r.name;
    b.append(img, name); b.onclick = () => start(r);
    pick.querySelector('.list').append(b);
  }

  let call = null; // كل ما يخص المكالمة الحالية
  const files = {};
  let modules = null;

  // يحمل المكتبة والمجسم والخلفية والترحيب مرة وحدة
  function preload(r) {
    modules ||= Promise.all(['/+esm', '/examples/jsm/loaders/GLTFLoader.js/+esm', '/examples/jsm/geometries/DecalGeometry.js/+esm', '/examples/jsm/loaders/RGBELoader.js/+esm']
      .map(path => import(CDN + path))).catch(e => { modules = null; throw e; });
    modules.catch(() => {});
    const get = url => fetch(url).then(res => res.ok ? res.blob() : null).then(b => b && URL.createObjectURL(b)).catch(() => null);
    files[r.model] ||= get(r.model).then(u => u || get(r.model.replace('.glb', ' (1).glb'))); // يقبل الاسم مع (1)
    files[r.bg] ||= get(r.bg);
  }

  // ما فيه خطوة تعلق للأبد: بعد المهلة يطلع وش اللي وقف
  const within = (promise, ms, what) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(what)), ms);
    Promise.resolve(promise).then(resolve, reject).finally(() => clearTimeout(timer));
  });

  async function request(body, signal) {
    const { data: { session } } = await within(db.auth.getSession(), 6000, 'تسجيل الدخول علق، حدّث الصفحة');
    let res;
    try {
      res = await fetch(`${URL_DB}/functions/v1/voice404`, {
        method: 'POST', signal,
        headers: { apikey: KEY, Authorization: 'Bearer ' + session?.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (e) {
      if (e.name === 'AbortError' || e.name === 'TimeoutError') throw new Error('الرد تأخر، جرب مرة ثانية');
      throw new Error('ما وصلت لدالة voice404، تأكد إنها منشورة بهذا الاسم');
    }
    if (!res.ok) {
      const out = await res.json().catch(() => ({}));
      throw new Error((out.error || out.message || out.msg || 'خطأ') + ' (voice404: ' + res.status + ')');
    }
    return res;
  }

  const sleep = ms => new Promise(done => setTimeout(done, ms));
  // بعض الجوالات توقف الصوت ولا ترد على resume، فما ننتظرها للأبد: نطلب لمسة
  async function wake(c) {
    let asked = false;
    while (c === call && c.audio.state !== 'running') {
      await Promise.race([c.audio.resume().catch(() => {}), sleep(700)]);
      if (c.audio.state === 'running') break;
      asked = true; state('المس الشاشة عشان يشتغل الصوت');
    }
  }
  screen.addEventListener('pointerdown', () => call?.audio.resume().catch(() => {}));

  // نغمة الانتظار: ترن لين يرد
  function ring(audio) {
    const out = audio.createGain(); out.gain.value = .12; out.connect(audio.destination);
    const beep = () => {
      const o = audio.createOscillator(); o.frequency.value = 425; o.connect(out);
      o.start(); o.stop(audio.currentTime + 1);
    };
    beep();
    const timer = setInterval(beep, 2500);
    return () => { clearInterval(timer); out.disconnect(); };
  }

  async function start(robot) {
    pick.hidden = true; screen.hidden = false;
    el('vcName').textContent = robot.name; el('vcText').textContent = '';
    const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh; // المكالمة الثانية ما تطلع سوداء
    screen.style.background = `#0b100e url("${robot.face}") center 30% / 220px no-repeat`;
    el('vcMute').textContent = 'كتم المايك';
    // لازم ينشأ مع ضغطة المستخدم عشان يشتغل الصوت في آيفون
    const audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const c = call = { robot, audio, mood: 'happy', muted: false, level: 0, at: 0, playing: [], caption: '', abort: new AbortController() };
    preload(robot);
    c.stopRing = ring(audio);
    state('يرن…');
    try {
      c.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch { c.stopRing(); if (c === call) state('اسمح بالمايك ثم أعد المكالمة'); return; }
    if (c !== call) return c.stream.getTracks().forEach(t => t.stop());
    audio.resume().catch(() => {});
    const face = avatar(c).catch(e => {
      console.error('avatar', e);
      if (c === call && !el('vcText').textContent) el('vcText').textContent = 'الوجه ما تحمل: ' + e.message;
    });
    try {
      // الاتصال يجهز وقت الرنين، عشان يرد على طول
      await Promise.all([connect(c), Promise.race([face, sleep(8000)])]);
    } catch (e) {
      c.stopRing();
      if (c === call) { state('ما قدرت أتصل'); el('vcText').textContent = e.message; }
      return;
    }
    c.stopRing();
    if (c !== call) return;
    await wake(c);
    if (c !== call) return;
    listen(c);
    send(c, { realtimeInput: { text: 'المستخدم اتصل عليك الحين، رد عليه بترحيب قصير وعرف باسمك.' } });
  }

  function end() {
    const c = call; call = null; screen.hidden = true;
    if (!c) return;
    c.stopRing?.();
    c.abort.abort();
    c.ws?.close();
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
  // لمس الوجه يقاطع الكلام
  screen.addEventListener('click', e => { if (e.target === canvas && call && isTalking(call)) { call.skip = true; hushRobot(call); } });
  const state = t => el('vcState').textContent = t;

  /* ---------- الاتصال المباشر بـ Gemini Live ---------- */
  const WS = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=';
  const send = (c, message) => { if (c.ws?.readyState === 1) c.ws.send(JSON.stringify(message)); };
  const isTalking = c => c.audio.currentTime < c.at;

  async function connect(c) {
    const problems = [];
    for (const model of [0, 1, 2]) {
      state('1/2 أجيب مفتاح المكالمة…');
      const res = await within(request({ robot: c.robot.id, model, handle: c.handle }, c.abort.signal), 15000, 'دالة voice404 ما ردت خلال 15 ثانية، شيّك على Logs حقتها');
      const { token, setup, error } = await within(res.json(), 5000, 'رد voice404 ما اكتمل');
      if (!token) throw new Error(error || 'حدّث دالة voice404 في Supabase');
      if (c !== call) return;
      state('2/2 أتصل بـ Gemini…');
      try { return await dial(c, token, setup); }
      catch (e) { problems.push(setup.model.replace('models/', '') + ': ' + e.message); console.error(e); }
    }
    throw new Error(problems.join(' | '));
  }

  function dial(c, token, setup) {
    return new Promise((resolve, reject) => {
      const ws = c.ws = new WebSocket(WS + encodeURIComponent(token));
      ws.binaryType = 'arraybuffer';
      let ready = false;
      const timer = setTimeout(() => { reject(new Error('Gemini ما رد خلال 8 ثواني (' + setup.model + ')')); ws.close(); }, 8000);
      ws.onopen = () => ws.send(JSON.stringify({ setup }));
      ws.onmessage = e => {
        const message = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data));
        if (message.sessionResumptionUpdate?.resumable) c.handle = message.sessionResumptionUpdate.newHandle;
        if (message.setupComplete) { c.openedAt = Date.now(); ready = true; clearTimeout(timer); resolve(); }
        if (c === call && message.serverContent) receive(c, message.serverContent);
      };
      ws.onclose = e => {
        clearTimeout(timer);
        if (!ready) return reject(new Error('Gemini قفل الاتصال ' + e.code + ' ' + e.reason));
        if (c !== call || c.ws !== ws) return;
        const ended = text => { state('انتهت المكالمة'); el('vcText').textContent = text || 'اضغط إنهاء واتصل مرة ثانية'; };
        // انقطع بعد ما كان شغال: نرجع نتصل لحالنا
        if (Date.now() - c.openedAt < 5000) return ended(e.reason);
        state('أعيد الاتصال…');
        connect(c).catch(problem => { if (c === call) ended(problem.message); });
      };
    });
  }

  function receive(c, content) {
    if (content.interrupted) hushRobot(c);
    for (const part of content.modelTurn?.parts || []) {
      if (part.inlineData && !c.skip) enqueue(c, part.inlineData.data);
    }
    const text = content.outputTranscription?.text;
    if (text) {
      if (c.fresh) { c.caption = ''; c.fresh = false; }
      el('vcText').textContent = c.caption += text;
      c.mood = /آسف|أسف|للأسف|الله يعين/.test(c.caption) ? 'sad' : /ما شاء الله|معقولة|جد؟|والله؟/.test(c.caption) ? 'surprised' : 'happy';
    }
    if (content.turnComplete || content.interrupted) { c.skip = false; c.fresh = true; }
  }

  // يشغل صوت PCM 24kHz أول ما يوصل
  function enqueue(c, b64) {
    if (!c.meter) {
      c.meter = c.audio.createAnalyser(); c.meter.fftSize = 512; c.meter.connect(c.audio.destination);
    }
    const bytes = Uint8Array.from(atob(b64), x => x.charCodeAt(0));
    const pcm = new Int16Array(bytes.buffer, 0, bytes.length >> 1);
    if (!pcm.length) return;
    const buffer = c.audio.createBuffer(1, pcm.length, 24000), channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;
    const source = c.audio.createBufferSource();
    source.buffer = buffer; source.connect(c.meter);
    c.at = Math.max(c.at, c.audio.currentTime + .04);
    source.start(c.at); c.at += buffer.duration;
    c.playing.push(source);
    source.onended = () => c.playing.splice(c.playing.indexOf(source), 1);
    const samples = new Float32Array(c.meter.fftSize);
    c.measure = () => {
      if (!isTalking(c)) return 0;
      c.meter.getFloatTimeDomainData(samples);
      return Math.min(1, Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length) * 6);
    };
  }

  function hushRobot(c) {
    [...c.playing].forEach(x => x.stop());
    c.playing = []; c.at = 0;
  }

  /* ---------- المايك: يرسل صوتك أول بأول ---------- */
  function listen(c) {
    const src = c.audio.createMediaStreamSource(c.stream), node = c.audio.createScriptProcessor(1024, 1, 1);
    const ratio = c.audio.sampleRate / 16000;
    let shown = '', heardAt = 0;
    node.onaudioprocess = e => {
      if (c !== call || c.ws?.readyState !== 1) return;
      const data = e.inputBuffer.getChannelData(0), talking = isTalking(c);
      const silent = c.muted || talking; // وهو يتكلم نرسل سكوت، عشان ما يسمع نفسه
      const pcm = new Int16Array(Math.floor(data.length / ratio));
      let energy = 0;
      for (let i = 0; i < pcm.length; i++) {
        const from = Math.floor(i * ratio), to = Math.floor((i + 1) * ratio);
        let sum = 0; for (let j = from; j < to; j++) sum += data[j];
        const v = silent ? 0 : Math.max(-1, Math.min(1, sum / (to - from)));
        energy += v * v; pcm[i] = v * 32767;
      }
      send(c, { realtimeInput: { audio: { data: btoa(String.fromCharCode(...new Uint8Array(pcm.buffer))), mimeType: 'audio/pcm;rate=16000' } } });
      if (Math.sqrt(energy / pcm.length) > .02) heardAt = performance.now();
      const now = talking ? 'يتكلم…' : c.muted ? 'المايك مكتوم' : performance.now() - heardAt < 600 ? 'أسمع صوتك…' : 'أسمعك…';
      if (now !== shown) state(shown = now);
    };
    src.connect(node); node.connect(c.audio.destination);
    c.mic = [src, node];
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
    const [THREE, { GLTFLoader }, { DecalGeometry }, { RGBELoader }] = await modules;
    const model = await files[c.robot.model];
    if (!model) { delete files[c.robot.model]; throw new Error('model'); }
    const gltf = await new GLTFLoader().loadAsync(model);
    if (c !== call) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    canvas.addEventListener('webglcontextlost', () => {
      if (c === call) el('vcText').textContent = 'الجوال ما قدر يعرض المجسم ثلاثي الأبعاد';
    });
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .05, 50);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environmentIntensity = .55;
    const sun = new THREE.DirectionalLight(0xfff1e0, 1.6); sun.position.set(1, 2, 2); scene.add(sun);
    const rim = new THREE.DirectionalLight(0x9ec5ff, 1.2); rim.position.set(-2, 2, -1); scene.add(rim);
    scene.add(gltf.scene);

    // خلفية غرفة حقيقية مصورة 360 درجة، وتنور الوجه بإضاءتها
    let bg = await new RGBELoader().loadAsync(await files[c.robot.bg]).catch(() => null);
    if (bg) {
      bg.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = pmrem.fromEquirectangular(bg).texture;
      scene.environmentIntensity = .65;
      scene.backgroundBlurriness = .025; // تمويه خفيف مثل كاميرا الجوال
      scene.backgroundIntensity = .5;
      sun.intensity = .8;
    } else { bg = new THREE.CanvasTexture(room()); bg.colorSpace = THREE.SRGBColorSpace; }
    scene.background = bg;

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

    const shirt = gltf.scene.getObjectByName('outfit_top');
    if (shirt) thobe(THREE, DecalGeometry, scene, gltf.scene, shirt, head, c.robot.logo);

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
      const thinking = false;
      set('eyeLookOutLeft', Math.max(0, lx), k); set('eyeLookInRight', Math.max(0, lx), k);
      set('eyeLookInLeft', Math.max(0, -lx), k); set('eyeLookOutRight', Math.max(0, -lx), k);
      set('eyeLookUpLeft', thinking ? .35 : Math.max(0, ly), k); set('eyeLookUpRight', thinking ? .35 : Math.max(0, ly), k);
      bones.Head.rotation.x = rest.x + Math.sin(t * .9) * .012 + c.level * .04;
      bones.Head.rotation.y = rest.y + Math.sin(t * .55) * .035;
      bones.Head.rotation.z = rest.z + Math.sin(t * .4) * .015;
      const dist = camera.aspect < .8 ? 1.75 : 1.5, angle = Math.sin(t * .23) * .045;
      camera.position.set(head.x + Math.sin(angle) * dist, head.y - .02, head.z + Math.cos(angle) * dist);
      camera.lookAt(head.x, head.y - .11, head.z);
      scene.backgroundRotation.y = c.robot.turn || 0;
      renderer.render(scene, camera);
    };
    c.dispose = () => {
      scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { Object.values(m).forEach(v => v?.isTexture && v.dispose()); m.dispose(); }); });
      bg.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
    };
    c.frame = requestAnimationFrame(draw);
  }

  // يحول القميص لثوب أبيض: ياقة، وأزرار، وشعار صغير على الصدر
  function thobe(THREE, DecalGeometry, scene, root, shirt, head, logo) {
    const m = shirt.material;
    m.map = null; m.color.set('#e9e7e1'); m.roughness = .85; m.metalness = 0; m.needsUpdate = true;
    const ray = new THREE.Raycaster(), v = (x, y, z) => new THREE.Vector3(x, y, z);
    const front = (x, y, what) => { ray.set(v(x, y, head.z + 1), v(0, 0, -1)); return ray.intersectObjects(what, true)[0]; };
    // أسفل فتحة الرقبة: أول ارتفاع نلقى فيه القماش بالنص
    let low = head.y - .08;
    while (low > head.y - .4 && front(head.x, low, [root])?.object !== shirt) low -= .005;
    const top = new THREE.Box3().setFromObject(shirt, true).max.y + .012;

    // ياقة مقفلة تلف على الرقبة وتغطي الفتحة
    const around = 96, down = 24, points = [], index = [], cz = head.z - .01;
    for (let j = 0; j <= down; j++) for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, f = Math.max(0, Math.cos(a)) ** 3;
      const bottom = top - .035 - Math.max(0, top - .035 - (low - .03)) * f;
      const y = top + (bottom - top) * j / down, dir = v(Math.sin(a), 0, Math.cos(a));
      ray.set(v(head.x, y, cz).addScaledVector(dir, .4), dir.clone().negate());
      const hit = ray.intersectObject(root, true).find(h => Math.hypot(h.point.x - head.x, h.point.z - cz) < .14);
      const r = (hit ? Math.hypot(hit.point.x - head.x, hit.point.z - cz) : .065) + .0075;
      points.push(head.x + dir.x * r, y, cz + dir.z * r);
    }
    for (let j = 0; j < down; j++) for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i, b = a + around + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setIndex(index); g.computeVertexNormals();
    const cloth = new THREE.MeshStandardMaterial({ color: m.color, roughness: .85, side: THREE.DoubleSide });
    scene.add(new THREE.Mesh(g, cloth));

    const seam = new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: .6 });
    const edge = []; for (let i = 0; i < around; i++) edge.push(v(...points.slice(i * 3, i * 3 + 3)));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 128, .0025, 8, true), seam));

    // الجيب المركزي بالأزرار
    scene.updateMatrixWorld(true);
    const all = scene.children.filter(o => o.isMesh || o === root), line = [];
    for (let y = top - .05; y > low - .17; y -= .012) {
      const hit = front(head.x, y, all);
      if (hit) line.push(v(head.x, y, hit.point.z + .0015));
    }
    if (line.length > 2) {
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 64, .0012, 6), seam));
      for (let i = 2; i < line.length; i += 4) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(.0048, 16, 12), seam);
        b.position.copy(line[i]); b.position.z += .001; b.scale.z = .5; scene.add(b);
      }
    }

    const hit = logo && front(head.x + .085, head.y - .27, [shirt]);
    if (!hit) return;
    const k = document.createElement('canvas'); k.width = 512; k.height = 256;
    const t = k.getContext('2d');
    t.font = '900 190px Arial, sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle';
    t.fillStyle = '#0d6b47'; t.fillText(logo, 256, 134);
    const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace;
    scene.add(new THREE.Mesh(
      new DecalGeometry(hit.object, hit.point, new THREE.Euler(), v(.075, .0375, .1)),
      new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })));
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
