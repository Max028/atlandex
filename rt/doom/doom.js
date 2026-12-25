// Doom in the page: runs doom.wasm (GPL 2, compiled from src/ with the page's own clang) on the free
// Freedoom levels, with their music played by an emulated AdLib card. Provides the few WASI calls the C library needs, over files kept in memory.
(() => {
  const BASE = document.currentScript.src;
  const KEYS = { ArrowRight: 0xae, ArrowLeft: 0xac, ArrowUp: 0xad, ArrowDown: 0xaf, Escape: 27, Enter: 13, NumpadEnter: 13, Tab: 9, Backspace: 0x7f, Space: 0xa2,
    ControlLeft: 0xa3, ControlRight: 0xa3, ShiftLeft: 0xb6, ShiftRight: 0xb6, Pause: 0xff, Minus: 45, Equal: 61 };
  for (let i = 1; i <= 10; i++) KEYS["F" + i] = 0x80 + 0x3a + i;
  KEYS.F11 = 0x80 + 0x57; KEYS.F12 = 0x80 + 0x58;
  const keyOf = e => KEYS[e.code] || (e.key.length === 1 && e.key.charCodeAt(0) < 127 ? e.key.toLowerCase().charCodeAt(0) : 0);

  // Files may be stored gzipped, and a host may or may not have undone that already: look at the bytes.
  async function load(name, progress) {
    const r = await fetch(new URL(name, BASE));
    if (!r.ok) throw new Error("download non riuscito: " + name);
    const chunks = []; let n = 0;
    for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); progress(n += value.length); }
    const blob = new Blob(chunks), head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
    if (head[0] !== 0x1f || head[1] !== 0x8b) return blob.arrayBuffer();
    return new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }

  class Exit extends Error {}
  function wasi(mem, files, onText) {
    const E = { BADF: 8, NOENT: 44, INVAL: 28 }, dec = new TextDecoder(), fds = new Map([[3, { dir: true }]]);
    const v = () => new DataView(mem().buffer), u8 = () => new Uint8Array(mem().buffer);
    const str = (p, n) => dec.decode(u8().slice(p, p + n)).replace(/^(\.?\/)+/, "").replace(/^\.$/, "");
    const each = (iov, n, fn) => { let t = 0; for (let i = 0; i < n; i++) { const p = v().getUint32(iov + 8 * i, true), l = v().getUint32(iov + 8 * i + 4, true), k = fn(p, l); t += k; if (k < l) break; } return t; };
    const stat = (p, dir, size) => { u8().fill(0, p, p + 64); v().setUint8(p + 16, dir ? 3 : 4); v().setBigUint64(p + 32, BigInt(size), true); return 0; };
    const f = {
      proc_exit() { throw new Exit("exit"); },
      environ_sizes_get(a, b) { v().setUint32(a, 0, true); v().setUint32(b, 0, true); return 0; }, environ_get: () => 0,
      clock_time_get(id, _, p) { v().setBigUint64(p, BigInt(Math.floor((id ? performance.now() : Date.now()) * 1e6)), true); return 0; },
      fd_prestat_get(fd, p) { if (fd !== 3) return E.BADF; v().setUint32(p, 0, true); v().setUint32(p + 4, 1, true); return 0; },
      fd_prestat_dir_name(fd, p) { u8()[p] = 47; return 0; },
      fd_fdstat_get(fd, p) { const o = fds.get(fd); if (!o && fd > 2) return E.BADF; u8().fill(0, p, p + 24); v().setUint8(p, fd < 3 ? 2 : o.dir ? 3 : 4); v().setBigUint64(p + 8, ~0n, true); v().setBigUint64(p + 16, ~0n, true); return 0; },
      fd_fdstat_set_flags: () => 0,
      fd_filestat_get(fd, p) { const o = fds.get(fd); return o ? stat(p, o.dir, o.dir ? 0 : files.get(o.name).length) : E.BADF; },
      path_filestat_get(fd, fl, p, n, out) { const s = str(p, n), d = files.get(s); return d ? stat(out, false, d.length) : s === "" || s.endsWith("/") ? stat(out, true, 0) : E.NOENT; },
      path_open(fd, df, p, n, oflags, r1, r2, ff, out) {
        const name = str(p, n);
        if (!files.has(name)) { if (!(oflags & 1)) return E.NOENT; files.set(name, new Uint8Array(0)); } else if (oflags & 8) files.set(name, new Uint8Array(0));
        let k = 4; while (fds.has(k)) k++;
        fds.set(k, { name, pos: ff & 1 ? files.get(name).length : 0 }); v().setUint32(out, k, true); return 0;
      },
      fd_close(fd) { fds.delete(fd); return 0; },
      fd_read(fd, iov, n, out) { const o = fds.get(fd); if (!o || o.dir) return E.BADF; const d = files.get(o.name); v().setUint32(out, each(iov, n, (p, l) => { const s = d.subarray(o.pos, o.pos + l); u8().set(s, p); o.pos += s.length; return s.length; }), true); return 0; },
      fd_write(fd, iov, n, out) {
        const o = fds.get(fd);
        if (fd !== 1 && fd !== 2 && (!o || o.dir)) return E.BADF;
        v().setUint32(out, each(iov, n, (p, l) => {
          const s = u8().slice(p, p + l);
          if (fd < 3) onText(dec.decode(s));
          else { let d = files.get(o.name); if (o.pos + l > d.length) { const x = new Uint8Array(o.pos + l); x.set(d); files.set(o.name, d = x); } d.set(s, o.pos); o.pos += l; }
          return l;
        }), true); return 0;
      },
      fd_seek(fd, off, wh, out) { const o = fds.get(fd); if (!o || o.dir) return E.BADF; o.pos = Number(off) + (wh === 0 ? 0 : wh === 1 ? o.pos : files.get(o.name).length); v().setBigUint64(out, BigInt(o.pos), true); return 0; },
      path_create_directory: () => 0,
      path_unlink_file(fd, p, n) { return files.delete(str(p, n)) ? 0 : E.NOENT; },
      path_remove_directory: () => 0,
      path_rename(fd, a, an, fd2, b, bn) { const s = str(a, an), d = files.get(s); if (!d) return E.NOENT; files.delete(s); files.set(str(b, bn), d); return 0; },
    };
    return new Proxy(f, { get: (t, k) => t[k] || (() => 52), has: () => true });
  }

  function audio() {
    const N = 2048; let ctx = null, out = null, next = 0; const bufs = new Map(), ch = new Map();
    try { ctx = new AudioContext(); } catch { /* no sound: the game goes on */ }
    const set = (c, vol, sep) => { c.gain.gain.value = vol / 127 * 0.6; c.pan.pan.value = Math.max(-1, Math.min(1, (sep - 128) / 128)); };
    const stop = n => { const c = ch.get(n); if (c) { ch.delete(n); c.src.onended = null; c.src.stop(); } };
    return {
      ctx, stop, musicOn: true,
      // Keeps about a quarter of a second of music queued. render(n) returns n stereo 16-bit samples.
      pump(render) {
        if (!ctx || ctx.state !== "running" || !this.musicOn) return;
        if (!out) { out = ctx.createGain(); out.gain.value = 2; out.connect(ctx.destination); }
        if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
        while (next < ctx.currentTime + 0.25) {
          const s = render(N), b = ctx.createBuffer(2, N, ctx.sampleRate), src = ctx.createBufferSource();
          for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < N; i++) d[i] = s[2 * i + c] / 32768; }
          src.buffer = b; src.connect(out); src.start(next); next += N / ctx.sampleRate;
        }
      },
      setMusic(on) { this.musicOn = on; if (!on && out) { out.disconnect(); out = null; next = 0; } },
      playing: n => ch.has(n) ? 1 : 0, params: (n, vol, sep) => { const c = ch.get(n); if (c) set(c, vol, sep); },
      start(id, bytes, rate, n, vol, sep) {
        if (!ctx) return;
        stop(n);
        let b = bufs.get(id);
        if (!b) { b = ctx.createBuffer(1, bytes.length, Math.max(8000, rate)); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (bytes[i] - 128) / 128; bufs.set(id, b); }
        const c = { src: ctx.createBufferSource(), gain: ctx.createGain(), pan: ctx.createStereoPanner() };
        c.src.buffer = b; c.src.connect(c.gain).connect(c.pan).connect(ctx.destination); set(c, vol, sep);
        c.src.onended = () => { if (ch.get(n) === c) ch.delete(n); };
        ch.set(n, c); c.src.start();
      },
    };
  }

  // Starts the game on a <canvas>. onEnd(errorText or "") is called once, when it closes for any reason.
  self.avviaDoom = async (canvas, { onProgress, onStart, onEnd }) => {
    const snd = audio();  // made at once: browsers allow sound only right after a click
    let ended = false, raf = 0, pumping = 0, last = "";
    const queue = [], held = new Set(), ac = new AbortController(), g = canvas.getContext("2d");
    const press = (k, down) => { if (!k || down === held.has(k)) return; down ? held.add(k) : held.delete(k); queue.push((down ? 256 : 0) | k); };
    const release = () => { for (const k of [...held]) press(k, false); };
    const end = msg => { if (ended) return; ended = true; cancelAnimationFrame(raf); clearInterval(pumping); ac.abort(); if (snd.ctx) snd.ctx.close(); onEnd(msg); };
    const game = { end: () => end(""), press, release, music: on => snd.setMusic(on) };
    (async () => {
      const got = [0, 0], tell = i => n => { got[i] = n; onProgress(got[0] + got[1]); };
      const [code, wad] = await Promise.all([load("doom.wasm", tell(0)), load("freedoom1.wad.gz.wasm", tell(1))]);
      if (ended) return;
      let x; const mem = () => x.memory, files = new Map([["freedoom1.wad", new Uint8Array(wad)]]);
      const { instance } = await WebAssembly.instantiate(code, {
        wasi_snapshot_preview1: wasi(mem, files, t => { last = (last + t).slice(-400); }),
        dg: {
          frame: p => g.putImageData(new ImageData(new Uint8ClampedArray(mem().buffer.slice(p, p + 256000)), 320, 200), 0, 0),
          now: () => performance.now(), key: () => queue.shift() || 0,
          sound: (id, p, n, rate, c, vol, sep) => snd.start(id, new Uint8Array(mem().buffer, p, n), rate, c, vol, sep),
          params: snd.params, stop: snd.stop, playing: snd.playing,
        },
      });
      if (ended) return;
      x = instance.exports;
      const guard = fn => { try { fn(); return true; } catch (e) { end(e instanceof Exit ? (/error|not found|failed/i.test(last) ? last.trim() : "") : String(e && e.message || e)); return false; } };
      if (!guard(() => { x.__wasm_call_ctors(); x.start(snd.ctx ? snd.ctx.sampleRate : 0); })) return;
      onStart();
      const on = (t, ev, fn) => t.addEventListener(ev, fn, { signal: ac.signal });
      on(canvas, "keydown", e => { const k = keyOf(e); if (!k || e.metaKey || (e.code === "Tab" && e.shiftKey)) return; e.preventDefault(); e.stopPropagation(); /* the page changes card with the arrows */ if (!e.repeat) press(k, true); });
      on(canvas, "keyup", e => { const k = keyOf(e); if (k) { e.preventDefault(); press(k, false); } });
      on(canvas, "blur", release);
      on(canvas, "pointerdown", e => { canvas.focus(); if (e.pointerType === "mouse" && e.button === 0) press(0xa3, true); });
      on(window, "pointerup", e => { if (e.pointerType === "mouse") press(0xa3, false); });
      // Doom runs at 35 tics a second: one call per tic, whatever the screen's refresh rate.
      const render = n => new Int16Array(mem().buffer, x.music(n), n * 2);
      let tic = x.I_GetTime();
      const step = () => { raf = requestAnimationFrame(step); const t = x.I_GetTime(); if (t !== tic) { tic = t; guard(x.tick); } };
      // On its own timer, so a slow screen does not break the music. A hidden page stops the game, so the music too.
      pumping = setInterval(() => { if (!document.hidden) guard(() => snd.pump(render)); }, 50);
      raf = requestAnimationFrame(step); canvas.focus({ preventScroll: true });
    })().catch(e => end(String(e && e.message || e)));
    return game;
  };
})();
