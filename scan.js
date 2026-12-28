// مسح ضوئي: رفع فيديو، انتظار المعالجة، ثم التجول داخل المشهد
(() => {
const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
const open = el('<button type="button">مسح ضوئي</button>');
document.getElementById('new').after(open);
const box = el(`<div hidden style="position:fixed;inset:0;z-index:30;background:#0b1f17;color:#fff;touch-action:none">
<div data-view style="position:absolute;inset:0"></div>
<div data-menu style="position:relative;max-width:390px;margin:10vh auto;padding:16px;display:flex;flex-direction:column;gap:12px">
<b>صور الغرفة بهدوء: لف حولها على 3 ارتفاعات، بإضاءة قوية، أقل من 3 دقائق وبدقة 1080p. غرفة واحدة كل مرة.</b>
<label class="item">صور أو اختر فيديو<input data-video type="file" accept="video/*" hidden></label>
<button type="button" data-check>تحقق من آخر مسح</button>
<label class="item">افتح ملف مسح جاهز<input data-file type="file" accept=".ply,.splat,.ksplat" hidden></label></div>
<p data-say role="status" style="position:absolute;top:56px;inset-inline:16px;text-align:center;pointer-events:none"></p>
<button type="button" data-close style="position:absolute;top:8px;right:8px">إغلاق</button>
<div data-pad hidden><div data-stick style="position:absolute;bottom:24px;left:24px;width:120px;height:120px;border-radius:50%;background:#fff3"><i style="position:absolute;left:40px;top:40px;width:40px;height:40px;border-radius:50%;background:#fff"></i></div>
<div style="position:absolute;bottom:24px;right:16px;display:flex;flex-direction:column;gap:8px"><button type="button" data-up="1">ارفع</button><button type="button" data-up="-1">نزل</button><button type="button" data-flip>اقلب</button><a data-save class="item">حفظ</a></div></div></div>`);
document.body.append(box);
const q = (s) => box.querySelector(s), say = (t) => q('[data-say]').textContent = t;

async function api(path, opt = {}) {
  const { data: { session } } = await db.auth.getSession();
  const r = await fetch(`${URL_DB}/functions/v1/scan404${path}`, { ...opt, headers: { apikey: KEY, Authorization: 'Bearer ' + session?.access_token, ...opt.headers } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'صار خطأ ' + r.status);
  return r;
}

let viewer, raf, url, name, flipped = true, keys = {}, joy = [0, 0], lift = 0, yaw = 0, pitch = 0, last = null;

async function stop() {
  cancelAnimationFrame(raf);
  const v = viewer; viewer = null;
  if (v) await v.dispose().catch(() => {});
  q('[data-view]').replaceChildren();
}

async function show() {
  await stop();
  say('أجهز المشهد...');
  q('[data-menu]').hidden = true;
  try {
    const THREE = await import('three');
    const G = await import('https://cdn.jsdelivr.net/npm/@mkkellogg/gaussian-splats-3d@0.4.7/build/gaussian-splats-3d.module.js');
    const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 500);
    camera.position.set(0, 0, 3); camera.rotation.order = 'YXZ'; yaw = pitch = 0;
    viewer = new G.Viewer({ rootElement: q('[data-view]'), camera, useBuiltInControls: false, sharedMemoryForWorkers: false });
    const format = { ply: G.SceneFormat.Ply, splat: G.SceneFormat.Splat, ksplat: G.SceneFormat.KSplat }[name.split('.').pop().toLowerCase()];
    await viewer.addSplatScene(url, { format, rotation: flipped ? [1, 0, 0, 0] : [0, 0, 0, 1], showLoadingUI: true });
    viewer.start();
    q('[data-pad]').hidden = false; say('');
    let t = performance.now();
    const step = (now) => {
      const d = Math.min((now - t) / 1000, 0.05) * 2; t = now;
      const k = (a, b) => keys[a] || keys[b] ? 1 : 0;
      const x = joy[0] + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft');
      const z = joy[1] + k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
      camera.rotation.set(pitch, yaw, 0);
      camera.position.x += (x * Math.cos(yaw) + z * Math.sin(yaw)) * d;
      camera.position.z += (z * Math.cos(yaw) - x * Math.sin(yaw)) * d;
      camera.position.y += (lift + k('KeyE') - k('KeyQ')) * d;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  } catch (e) { console.error(e); say('ما قدرت أعرض الملف'); q('[data-menu]').hidden = false; }
}

function load(blob, fileName) {
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(blob); name = fileName;
  Object.assign(q('[data-save]'), { href: url, download: fileName });
  show();
}

q('[data-file]').onchange = (e) => { const f = e.target.files[0]; if (f) load(f, f.name); e.target.value = ''; };

q('[data-video]').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f || !confirm('الفيديو يترسل لخدمة KIRI Engine للمعالجة. متأكد؟')) return;
  if (f.size > 200e6) return say('الفيديو أكبر من 200 ميجا');
  const form = new FormData();
  form.append('isMesh', '0'); form.append('isMask', '0'); form.append('videoFile', f);
  try {
    say('أرفع الفيديو، لا تقفل الصفحة...');
    const { id } = await (await api('', { method: 'POST', body: form })).json();
    localStorage.setItem('scan404', id);
    say('انرفع. المعالجة تاخذ وقت، ارجع واضغط "تحقق من آخر مسح".');
  } catch (err) { say(err.message); }
};

q('[data-check]').onclick = async () => {
  const id = localStorage.getItem('scan404');
  if (!id) return say('ما فيه مسح سابق');
  try {
    say('أتحقق...');
    const { status } = await (await api('?id=' + id)).json();
    if (status === 1) return say('فشلت المعالجة، صور من جديد بإضاءة أحسن');
    if (status !== 2) return say('لسه تتعالج، جرب بعد شوي');
    say('أنزل المشهد...');
    const zip = await (await api('?download=1&id=' + id)).arrayBuffer();
    const { unzipSync } = await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/+esm');
    const found = Object.entries(unzipSync(new Uint8Array(zip))).find(([n]) => /\.(ply|splat|ksplat)$/i.test(n));
    if (!found) return say('الملف ما فيه مشهد');
    load(new Blob([found[1]]), found[0].split('/').pop());
  } catch (err) { say(err.message); }
};

// التحكم: أزرار، عصا، وسحب للنظر
open.onclick = () => box.hidden = false;
q('[data-close]').onclick = () => { stop(); box.hidden = true; keys = {}; q('[data-pad]').hidden = true; q('[data-menu]').hidden = false; say(''); };
q('[data-flip]').onclick = () => { flipped = !flipped; show(); };
addEventListener('keydown', (e) => { if (!box.hidden) keys[e.code] = true; });
addEventListener('keyup', (e) => delete keys[e.code]);
addEventListener('blur', () => keys = {});
box.querySelectorAll('[data-up]').forEach((b) => {
  b.onpointerdown = () => lift = +b.dataset.up;
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => lift = 0;
});
const stick = q('[data-stick]'), knob = stick.firstElementChild;
const move = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return;
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - 60) / 50, y = (e.clientY - r.top - 60) / 50;
  const l = Math.max(1, Math.hypot(x, y)); joy = [x / l, y / l];
  knob.style.transform = `translate(${joy[0] * 40}px,${joy[1] * 40}px)`;
};
stick.onpointerdown = (e) => { stick.setPointerCapture(e.pointerId); move(e); };
stick.onpointermove = move;
stick.onpointerup = stick.onpointercancel = () => { joy = [0, 0]; knob.style.transform = ''; };
const view = q('[data-view]');
view.onpointerdown = (e) => { view.setPointerCapture(e.pointerId); last = [e.clientX, e.clientY]; };
view.onpointermove = (e) => {
  if (!last || !view.hasPointerCapture(e.pointerId)) return;
  yaw -= (e.clientX - last[0]) * 0.005;
  pitch = Math.max(-1.4, Math.min(1.4, pitch - (e.clientY - last[1]) * 0.005));
  last = [e.clientX, e.clientY];
};
})();
