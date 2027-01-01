// Classic worker, one per language: loads that language's real interpreter or compiler
// (compiled to WebAssembly) and runs the code it is sent. Nothing leaves the browser.
// When the page itself loaded shim.js, this worker boots from a blob and __BASE holds its real URL.
const BASE = self.__BASE || self.location.href;
self.__SHIM = self.__SHIM || new URL("shim.js", BASE).href;
importScripts(self.__SHIM);
const here = p => new URL(p, BASE).href;
const say = (type, data) => postMessage({ type, ...data });
const status = text => say("status", { text });

// Everything a runtime prints, through stdout callbacks or console.*, ends up here.
let sink = null;
const write = (stream, text) => { if (sink) sink.push([stream, String(text)]); };
const line = stream => (...a) => { const t = a.map(v => typeof v === "string" ? v : fmt(v)).join(" "); write(stream, t.endsWith("\n") ? t : t + "\n"); };
// Some Emscripten builds look for document.currentScript to find their files.
const fakeDocument = src => { self.document = { currentScript: { src }, baseURI: src, title: "", createElement: () => ({}) }; };
const fmt = v => { try { return typeof v === "object" ? JSON.stringify(v) : String(v); } catch { return String(v); } };
const quiet = /^(Perl: |Loading |Loaded |\[mhs\]|Python initialization|wasmoon)/;
for (const [k, s] of [["log", "out"], ["info", "out"], ["warn", "err"], ["error", "err"], ["debug", null]]) {
  const orig = console[k].bind(console);
  console[k] = (...a) => { if (sink && s && !(typeof a[0] === "string" && quiet.test(a[0]))) line(s)(...a); else orig(...a); };
}

async function gunzip(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("download non riuscito: " + url);
  return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
// alcuni motori scrivono un byte per carattere: con i byte UTF-8 gli accenti restano giusti
const utf8 = s => Array.from(new TextEncoder().encode(s), x => String.fromCharCode(x)).join("");
const viaLive = (name, make, prepara = c => c) => async () => { const c = await make(); return code => c.run(prepara(code)); };

const ENGINES = {
  c: () => clang("c"), cpp: () => clang("cpp"), objc: () => clang("objc"),
  cobol: viaLive("cobol", () => (importScripts(here("cobol/cobol-wasm.global.js")), self.cobolWasm.createCompiler({ baseUrl: here("./"), clangBaseUrl: here("clang/") })), utf8),
  fortran: viaLive("fortran", () => (importScripts(here("fortran/fortran-wasm.global.js")), self.fortranWasm.createCompiler({ baseUrl: here("fortran/"), clangBaseUrl: here("clang/") }))),
  asm: viaLive("asm", () => (importScripts(here("asm/assembly-wasm.global.js")), self.assemblyWasm.createCompiler({ keystoneUrl: here("asm/keystone.js"), keystoneWasmUrl: here("asm/keystone.wasm"), unicornUrl: here("asm/unicorn_x86.js") }))),


  async java() {
    fakeDocument(here("java/java-wasm.iife.js"));
    importScripts(here("java/java-wasm.iife.js"));
    const rt = await self.JavaWasm.createRuntime({ baseUrl: here("java/"), workerUrl: here("java/worker-java.js") });
    return code => rt.run(code);
  },

  async kotlin() {
    importScripts(here("kt/kotlin-wasm.global.js"));
    const c = await self.kotlinWasm.createCompiler({ baseUrl: here("kt/"), onProgress: p => status(`Scarico il compilatore Kotlin… ${Math.round(p * 100)}%`) });
    return code => c.run(code);
  },

  async scala() {
    fakeDocument(here("scala/scala-wasm.iife.js"));
    importScripts(here("scala/scala-wasm.iife.js"));
    const rt = await self.ScalaWasm.createRuntime({ baseUrl: here("scala/") });
    return code => rt.run(code);
  },

  async swift() {
    fakeDocument(here("swift/dist/swift-wasm.iife.js"));
    importScripts(here("swift/dist/swift-wasm.iife.js"));
    const rt = await self.SwiftWasm.createRuntime({ baseUrl: here("swift/toolchain/"), onProgress: p => p && p.total && status(`Scarico ${p.name}… ${Math.round(p.loaded / p.total * 100)}%`) });
    return code => rt.run(code);
  },

  async rust() {
    const w = new Worker(here("rust/dist/worker.iife.js"));
    let pending = null;
    await new Promise((resolve, reject) => {
      w.onmessage = ({ data: m }) => {
        if (m.type === "ready") resolve();
        else if (m.type === "progress") status("Scarico rustc e Miri… " + (m.loaded && m.total ? Math.round(m.loaded / m.total * 100) + "%" : ""));
        else if (m.type === "result" && pending) pending.resolve(m);
        else if ((m.type === "run-error" || m.type === "error") && pending) pending.reject(new Error(m.message || m.error));
        else if (m.type === "error" || m.type === "init-error") reject(new Error(m.message || m.error));
      };
      w.postMessage({ type: "init", toolchain: { baseUrl: here("rust/toolchain"), gzipped: true } });
    });
    let n = 0;
    return code => new Promise((resolve, reject) => { pending = { resolve, reject }; w.postMessage({ type: "run", id: ++n, code }); });
  },

  async vb() {
    fakeDocument(here("vb/vb-compiler.js"));
    importScripts(here("vb/vb-compiler.js"));
    self.VbRunner.baseUrl = here("vb/");
    return code => self.VbRunner.run(code);
  },

  // The Go 1.12 compiler and linker, themselves compiled to WebAssembly; only the runtime
  // package is prebuilt, so programs use the println builtin rather than fmt.
  async go() {
    importScripts(here("go/wasm_exec.js"));
    const [compile, link] = await Promise.all(["compile", "link"].map(async c => new Uint8Array(await gunzip(here(`go/${c}.wasm.gz`)))));
    const pkgs = ["runtime", "internal/bytealg", "internal/cpu", "runtime/internal/atomic", "runtime/internal/math", "runtime/internal/sys"];
    await Promise.all(pkgs.map(async p => writeToGoFilesystem(`/golang/${p}.a`, new Uint8Array(await (await fetch(here(`go/pkg/${p}.a`))).arrayBuffer()))));
    writeToGoFilesystem("/importcfg", "packagefile runtime=/golang/runtime.a");
    writeToGoFilesystem("/importcfg.link", "packagefile command-line-arguments=main.a\n" + pkgs.map(p => `packagefile ${p}=/golang/${p}.a`).join("\n"));
    const dec = new TextDecoder();
    self.goStdout = b => write("out", dec.decode(b));
    self.goStderr = b => write("err", dec.decode(b));
    const exec = (wasm, args) => new Promise((resolve, reject) => {
      const go = new Go();
      go.exit = resolve;
      go.argv = go.argv.concat(args || []);
      WebAssembly.instantiate(wasm, go.importObject).then(r => go.run(r.instance)).catch(reject);
    });
    return async code => {
      writeToGoFilesystem("/main.go", code);
      let rc = await exec(compile, ["-p", "main", "-complete", "-dwarf=false", "-pack", "-importcfg", "importcfg", "main.go"]);
      if (!rc) rc = await exec(link, ["-importcfg", "importcfg.link", "-buildmode=exe", "main.a"]);
      if (!rc) rc = await exec(readFromGoFilesystem("a.out"));
      return { exitCode: rc || 0 };
    };
  },

  // GNU Octave 7, the free interpreter that runs MATLAB code.
  async matlab() {
    fakeDocument(here("octave/octave.js"));
    importScripts(here("octave/octave.js"));
    // Octave prints an uncaught error itself; its last-error message stays set across runs and
    // after errors caught by try/catch, so only what is printed during this run counts.
    let failed = false;
    const err = line("err");
    const M = await new Promise((resolve, reject) => {
      const mod = { locateFile: f => here("octave/" + f), print: line("out"), onAbort: reject,
        printErr: s => { if (/^error: /.test(s)) failed = true; err(s); } };
      mod.postRun = () => resolve(mod);
      self.OCTAVE(mod);
    });
    M.execute_interp && M.execute_interp();
    return code => {
      M.eval_string("clear all");
      failed = false;
      M.eval_string(code);
      return { exitCode: failed ? 1 : 0 };
    };
  },

  async r() {
    const { WebR, ChannelType } = await import(here("r/webr.js"));
    const webR = new WebR({ baseUrl: here("r/"), channelType: ChannelType.PostMessage, interactive: false });
    await webR.init();
    const shelter = await new webR.Shelter();
    return async code => {
      try {
        const res = await shelter.captureR(code, { withAutoprint: true, captureStreams: true, captureConditions: false });
        for (const o of res.output) write(o.type === "stderr" ? "err" : "out", o.data + "\n");
        return { exitCode: 0 };
      } catch (e) { write("err", "Errore: " + (e.message || e) + "\n"); return { exitCode: 1 }; }
      finally { shelter.purge(); }
    };
  },

  // Brainfuck has no official toolchain: this compiles the program straight to a WebAssembly
  // module (one instruction group per symbol) and lets the browser's engine run it natively.
  async brainfuck() {
    const uleb = n => { const b = []; do { let x = n & 127; n >>>= 7; if (n) x |= 128; b.push(x); } while (n); return b; };
    const sleb = n => { const b = []; for (;;) { const x = n & 127; n >>= 7; if ((n === 0 && !(x & 64)) || (n === -1 && (x & 64))) { b.push(x); return b; } b.push(x | 128); } };
    const vec = items => [...uleb(items.length), ...items.flat()];
    const sec = (id, body) => [id, ...uleb(body.length), ...body];
    const str = s => vec([...new TextEncoder().encode(s)].map(c => [c]));
    const compile = src => {
      const ops = src.replace(/[^<>+\-.,[\]]/g, "");
      const P = [0x20, 0], code = [];
      let depth = 0;
      for (let i = 0; i < ops.length;) {
        const c = ops[i]; let n = 1;
        if ("<>+-".includes(c)) while (ops[i + n] === c) n++;
        i += n;
        if (c === ">" || c === "<") code.push(...P, 0x41, ...sleb(c === ">" ? n : -n), 0x6a, 0x41, ...sleb(0xffff), 0x71, 0x21, 0);
        else if (c === "+" || c === "-") code.push(...P, ...P, 0x2d, 0, 0, 0x41, ...sleb(c === "+" ? n : -n), 0x6a, 0x3a, 0, 0);
        else if (c === ".") code.push(...P, 0x2d, 0, 0, 0x10, 0);
        else if (c === ",") code.push(...P, 0x10, 1, 0x3a, 0, 0);
        else if (c === "[") { depth++; code.push(0x02, 0x40, 0x03, 0x40, ...P, 0x2d, 0, 0, 0x45, 0x0d, 1); }
        else if (c === "]") { if (!depth--) throw new Error("] senza ["); code.push(...P, 0x2d, 0, 0, 0x0d, 0, 0x0b, 0x0b); }
      }
      if (depth) throw new Error("[ senza ]");
      const body = [...vec([[1, 0x7f]]), ...code, 0x0b];
      return new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0,
        ...sec(1, vec([[0x60, 1, 0x7f, 0], [0x60, 0, 1, 0x7f], [0x60, 0, 0]])),
        ...sec(2, vec([[...str("env"), ...str("out"), 0, 0], [...str("env"), ...str("inp"), 0, 1]])),
        ...sec(3, vec([[2]])),
        ...sec(5, vec([[0, 1]])),
        ...sec(7, vec([[...str("run"), 0, 2]])),
        ...sec(10, vec([[...uleb(body.length), ...body]]))]);
    };
    return async code => {
      let bytes;
      try { bytes = compile(code); } catch (e) { write("err", "Errore di compilazione: " + e.message + "\n"); return { exitCode: 1 }; }
      let buf = [];
      const flush = () => { if (buf.length) { write("out", new TextDecoder().decode(new Uint8Array(buf))); buf = []; } };
      const { instance } = await WebAssembly.instantiate(bytes, { env: { out: c => { buf.push(c); if (c === 10) flush(); }, inp: () => 0 } });
      instance.exports.run();
      flush();
      write("out", `\n[compilato in ${bytes.length} byte di WebAssembly]\n`);
      return { exitCode: 0 };
    };
  },

  // Bash runs on a real Linux kernel (Alpine 3.21) booted inside v86, an x86 PC emulator.
  // The serial port is the terminal: the script is written to /tmp with a heredoc, then run.
  async bash() {
    importScripts(here("linux/libv86.js"));
    const emu = new V86({
      wasm_path: here("linux/v86.wasm"),
      memory_size: 256 << 20, vga_memory_size: 2 << 20,
      bios: { url: here("linux/seabios.bin") }, vga_bios: { url: here("linux/vgabios.bin") },
      bzimage: { url: here("linux/bzimage") }, initrd: { url: here("linux/initrd.img") },
      cmdline: "console=ttyS0 quiet loglevel=3 rdinit=/bin/sh panic=-1 acpi=off pci=nomsi",
      autostart: true, disable_keyboard: true, disable_mouse: true, disable_speaker: true,
    });
    let tty = "", waiter = null;
    const dec = new TextDecoder();
    emu.add_listener("serial0-output-byte", b => {
      tty += dec.decode(new Uint8Array([b]), { stream: true });
      if (waiter && waiter.test.test(tty)) { const w = waiter; waiter = null; w.done(); }
    });
    const until = test => new Promise(done => { if (test.test(tty)) done(); else waiter = { test, done }; });
    status("Avvio Linux nella macchina virtuale x86…");
    await until(/# $/);
    tty = "";
    emu.serial0_send("stty -echo; export PS1= PS2= HOME=/root PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin TERM=dumb; " +
      "mount -t devtmpfs dev /dev; mount -t proc proc /proc; mount -t sysfs sys /sys; mount -t tmpfs tmp /tmp; cd /tmp; echo __RE''ADY__\n");
    await until(/__READY__\r?\n/);
    // The serial port carries bytes: send the script as UTF-8.
    const bytes = s => String.fromCharCode(...new TextEncoder().encode(s));
    return async code => {
      tty = "";
      emu.serial0_send(bytes("cat > /tmp/main.sh <<'__ATLANTE_EOF__'\n" + code.replace(/\r/g, "") + "\n__ATLANTE_EOF__\n" +
        "echo __BE''GIN__; bash /tmp/main.sh </dev/null; echo __E''ND__$?\n"));
      await until(/__END__\d+/);
      const out = tty.replace(/\r/g, "");
      const body = out.slice(out.indexOf("__BEGIN__\n") + 10, out.lastIndexOf("__END__"));
      write("out", body);
      return { exitCode: +out.match(/__END__(\d+)/)[1] };
    };
  },

  async yaml() {
    importScripts(here("lib/js-yaml.js"));
    return code => {
      try { write("out", JSON.stringify(jsyaml.load(code), null, 2) + "\n"); return { exitCode: 0 }; }
      catch (e) { write("err", e.message + "\n"); return { exitCode: 1 }; }
    };
  },

  async python() {
    importScripts(here("py/pyodide.js"));
    const py = await loadPyodide({ indexURL: here("py/"), stdout: line("out"), stderr: line("err") });
    return async code => {
      try { await py.runPythonAsync(code); return { exitCode: 0 }; }
      catch (e) { write("err", String(e.message || e).replace(/^[\s\S]*?(?=  File "<exec>")/, "Traceback (most recent call last):\n")); return { exitCode: 1 }; }
    };
  },

  async ruby() {
    importScripts(here("rb/browser.umd.js"));
    const mod = await WebAssembly.compile(await gunzip(here("rb/ruby.wasm.gz")));
    // La libreria scrive con console.log, che qui va a capo ogni volta: così print resterebbe spezzato su più righe.
    const { log, warn } = console;
    console.log = t => write("out", t); console.warn = t => write("err", t);
    let vm;
    try { ({ vm } = await self["ruby-wasm-wasi"].DefaultRubyVM(mod, { consolePrint: true })); }
    finally { console.log = log; console.warn = warn; }
    return code => {
      try { vm.eval(code + "\n$stdout.flush\n$stderr.flush"); return { exitCode: 0 }; }
      catch (e) { write("err", String(e.message || e)); return { exitCode: 1 }; }
    };
  },

  async lua() {
    importScripts(here("lua/index.js"));
    const lua = await new self.wasmoon.LuaFactory(here("lua/glue.wasm")).createEngine();
    // wasmoon hands print() to console.log; io.write goes the same way here.
    lua.global.set("__write", s => write("out", s));
    await lua.doString("io.write = function(...) for i = 1, select('#', ...) do __write(tostring((select(i, ...)))) end end");
    lua.global.set("print", (...a) => write("out", a.map(v => v === null || v === undefined ? "nil" : typeof v === "object" ? "table" : String(v)).join("\t") + "\n"));
    return async code => {
      try { await lua.doString(code); return { exitCode: 0 }; }
      catch (e) { write("err", String(e.message || e)); return { exitCode: 1 }; }
    };
  },

  // Luau's official web build (one file, the WebAssembly is inside). print() goes through console.log.
  async luau() {
    await new Promise((resolve, reject) => {
      self.Module = { onRuntimeInitialized: resolve, onAbort: reject };
      importScripts(here("luau/luau.js"));
    });
    const esegui = self.Module.cwrap("executeScript", "string", ["string"]), controlla = self.Module.cwrap("checkScript", "string", ["string", "number"]);
    return code => {
      // Come in Roblox: con --!strict gli errori di tipo si vedono, ma il programma parte lo stesso.
      if (/^(\s*--[^\n]*\n)*\s*--!strict\b/.test(code)) {
        const tipi = controlla(code, 0);
        if (tipi) write("err", "Controllo dei tipi:\n" + tipi.replace(/^(\d+): /gm, "riga $1: ") + "\n");
      }
      const errore = esegui(code);
      if (!errore) return { exitCode: 0 };
      write("err", errore.replace(/^stdin:/gm, "riga ") + (/\b(script|workspace|game|Instance|Vector3|Color3|Enum|task)\b/.test(code) && /attempt to (index|call) (a )?nil/.test(errore) ? "\nscript, workspace, Instance e gli altri oggetti del gioco esistono solo dentro Roblox.\n" : ""));
      return { exitCode: 1 };
    };
  },

  // The Zig compiler (built for WASI by the zigtools playground) makes a WebAssembly program, which then runs here.
  async zig() {
    importScripts(here("zig/wasi.js"));
    const { WASI, File, Directory, OpenFile, PreopenDirectory, ConsoleStdout } = self.wasiShim;
    const [zig, rt, tar] = await Promise.all([
      fetch(here("zig/zig.wasm")).then(r => r.arrayBuffer()).then(b => WebAssembly.compile(b)),
      fetch(here("zig/compiler_rt.wasm")).then(r => r.arrayBuffer()).then(b => new Uint8Array(b)),
      gunzip(here("zig/lib.tar.gz")).then(b => new Uint8Array(b)),
    ]);
    // la libreria standard è un archivio tar: blocchi da 512 byte, un'intestazione e poi il contenuto
    const lib = new Map(), dec = new TextDecoder(), testo = (p, n) => dec.decode(tar.subarray(p, p + n)).replace(/\0[\s\S]*$/, "");
    for (let p = 0, lungo = ""; p + 512 <= tar.length && tar[p];) {
      const n = parseInt(testo(p + 124, 12), 8) || 0, tipo = String.fromCharCode(tar[p + 156] || 48), corpo = tar.subarray(p + 512, p + 512 + n);
      const prefisso = testo(p + 345, 155), nome = lungo || (prefisso ? prefisso + "/" : "") + testo(p, 100);
      lungo = tipo === "L" ? dec.decode(corpo).replace(/\0+$/, "") : "";
      if (tipo === "0" && nome.startsWith("lib/")) {
        const vie = nome.slice(4).split("/"), ultimo = vie.pop();
        let d = lib;
        for (const v of vie) { if (!d.has(v)) d.set(v, new Directory(new Map())); d = d.get(v).contents; }
        d.set(ultimo, new File(corpo, { readonly: true }));
      }
      p += 512 + Math.ceil(n / 512) * 512;
    }
    const cache = new PreopenDirectory("/cache", new Map());
    const avvia = async (modulo, args, cartelle, flusso) => {
      const uscita = () => { const d = new TextDecoder(), c = new ConsoleStdout(b => write(flusso, d.decode(b, { stream: true }))); c.fd_pwrite = () => ({ ret: 70, nwritten: 0 }); return c; };
      const wasi = new WASI(args, [], [new OpenFile(new File([])), uscita(), uscita(), ...cartelle], { debug: false });
      return wasi.start(await WebAssembly.instantiate(modulo, { wasi_snapshot_preview1: wasi.wasiImport }));
    };
    return async code => {
      const qui = new PreopenDirectory(".", new Map([["main.zig", new File(new TextEncoder().encode(code))], ["compiler_rt.o", new File(rt)]]));
      const esito = await avvia(zig, ["zig.wasm", "build-exe", "main.zig", "compiler_rt.o", "-fno-compiler-rt", "-fno-ubsan-rt"], [qui, new PreopenDirectory("/lib", lib), cache], "err");
      const fatto = qui.dir.contents.get("main.wasm");
      if (esito || !fatto) return { exitCode: esito || 1 };
      // std.debug.print scrive sul canale degli errori: qui è la stampa normale del programma
      try { return { exitCode: await avvia(await WebAssembly.compile(fatto.data), ["main.wasm"], [new PreopenDirectory(".", new Map())], "out") }; }
      catch (e) { write("err", "Il programma si è fermato: " + (e.message || e) + "\n"); return { exitCode: 1 }; }
    };
  },

  async sql() {
    importScripts(here("sql/sql-wasm.js"));
    const SQL = await initSqlJs({ locateFile: f => here("sql/" + f) });
    return code => {
      const db = new SQL.Database();
      try {
        for (const r of db.exec(code)) {
          const w = r.columns.map((c, i) => Math.max(c.length, ...r.values.map(v => String(v[i] ?? "NULL").length)));
          const row = v => v.map((x, i) => String(x ?? "NULL").padEnd(w[i])).join(" │ ");
          write("out", [row(r.columns), w.map(n => "─".repeat(n)).join("─┼─"), ...r.values.map(row)].join("\n") + "\n\n");
        }
        return { exitCode: 0 };
      } catch (e) { write("err", "Errore SQLite: " + e.message); return { exitCode: 1 }; }
      finally { db.close(); }
    };
  },

  async php() {
    await new Promise((resolve, reject) => {
      self.PHP = { locateFile: f => here("php/" + f), print: line("out"), printErr: line("err"), onRuntimeInitialized: resolve, onAbort: reject };
      fakeDocument(here("php/php-web.js"));
      importScripts(here("php/php-web.js"));
    });
    const M = self.PHP;
    return code => { const r = M.ccall("pib_eval", "number", ["string"], ["?>" + code]); M.ccall("pib_eval", "number", ["string"], ["flush();"]); return { exitCode: r === 0 ? 0 : 1 }; };
  },

  // Perl's main() can run only once per instance: the page throws this worker away after each run.
  async perl() {
    await new Promise((resolve, reject) => {
      self.Module = {
        noInitialRun: true, noExitRuntime: true, arguments: [],
        print: line("out"), printErr: line("err"),
        locateFile: f => here("perl/" + f),
        onRuntimeInitialized: resolve, onAbort: reject,
      };
      importScripts(here("perl/emperl.js"));
    });
    return code => {
      let exitCode = 0;
      try { self.Module.callMain(["-e", code]); } catch (e) { if (e && e.status !== undefined) exitCode = e.status; else throw e; }
      return { exitCode, single: true };
    };
  },

  async javascript() {
    return async code => {
      try { await (0, eval)(`(async () => {\n${code}\n})()`); return { exitCode: 0 }; }
      catch (e) { write("err", (e && e.stack) || String(e)); return { exitCode: 1 }; }
    };
  },

  async typescript() {
    importScripts(here("lib/typescript.js"));
    const names = ["es5", "es2015.core", "es2015.collection", "es2015.iterable", "es2015.symbol", "es2015.symbol.wellknown", "es2015.promise", "es2015.generator", "es2015.proxy", "es2015.reflect", "decorators", "decorators.legacy"];
    const libs = Object.fromEntries(await Promise.all(names.map(async n => ["lib." + n + ".d.ts", await (await fetch(here("ts/lib." + n + ".d.ts"))).text()])));
    libs["console.d.ts"] = "declare var console: { log(...a: any[]): void; error(...a: any[]): void; warn(...a: any[]): void };";
    const js = await ENGINES.javascript();
    return async code => {
      const opts = { target: ts.ScriptTarget.ES2015, strict: true, noLib: false, lib: names.map(n => "lib." + n + ".d.ts"), types: [] };
      const files = { ...libs, "main.ts": code };
      const out = {};
      const host = {
        getSourceFile: (n, v) => n in files ? ts.createSourceFile(n, files[n], v) : undefined,
        getDefaultLibFileName: () => "lib.es5.d.ts", writeFile: (n, t) => { out[n] = t; },
        getCurrentDirectory: () => "/", getDirectories: () => [], fileExists: n => n in files, readFile: n => files[n],
        getCanonicalFileName: n => n, useCaseSensitiveFileNames: () => true, getNewLine: () => "\n",
      };
      const prog = ts.createProgram(["main.ts", "console.d.ts"], opts, host);
      const diags = ts.getPreEmitDiagnostics(prog);
      if (diags.length) {
        for (const d of diags) {
          const pos = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start) : null;
          write("err", `main.ts${pos ? `(${pos.line + 1},${pos.character + 1})` : ""}: error TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}\n`);
        }
        return { exitCode: 2 };
      }
      prog.emit();
      return js(out["main.js"]);
    };
  },

  async clojure() {
    importScripts(here("lib/scittle.js")); // Scittle 0.8.34 (SCI, Eclipse Public License 1.0): Clojure interpreted in JavaScript
    return code => {
      // Scittle prints its own multi-line error banner through console.error: keep only the position from it
      const err = console.error, banner = [];
      console.error = (...a) => banner.push(a.join(" "));
      try { self.scittle.core.eval_string(code); return { exitCode: 0 }; }
      catch (e) {
        const at = banner.join("\n").match(/Location: (\d+):(\d+)/);
        write("err", (at ? `Riga ${at[1]}, colonna ${at[2]}: ` : "") + ((e && e.message) || String(e)) + "\n");
        return { exitCode: 1 };
      }
      finally { console.error = err; }
    };
  },

  async lisp() {
    self.window = self.window || self;
    self.document = self.document || { querySelector: () => null, querySelectorAll: () => [] };
    const B = (await import(here("lib/biwascheme.mjs"))).default;
    B.Port.current_output = new B.Port.CustomOutput(s => write("out", s));
    return code => new Promise(res => {
      const it = new B.Interpreter(e => { write("err", (e && e.message) || String(e)); res({ exitCode: 1 }); });
      it.evaluate(code, () => res({ exitCode: 0 }));
    });
  },
};

function clang(lang) {
  return (async () => {
    if (!self.clangWasm) importScripts(here("clang/clang-wasm.global.js"));
    const c = await self.clangWasm.createCompiler(lang, { baseUrl: here("clang/") });
    // Per Objective-C il motore scrive il sorgente un byte per carattere: gli si passa il testo già in UTF-8, o le lettere accentate si rovinano.
    return code => c.run(lang === "objc" ? utf8(code) : code);
  })();
}

// The toolchains return results in a few different shapes.
function norm(r) {
  r = r || {};
  const errs = (r.errors || []).map(e => typeof e === "string" ? e : e.message || e.text || fmt(e)).join("\n");
  const err = typeof r.error === "string" ? r.error : r.error ? r.error.message || fmt(r.error) : "";
  return {
    stdout: r.output ?? r.stdout ?? "",
    stderr: [r.output != null ? "" : r.stderr, errs, err].filter(Boolean).join("\n"),
    exitCode: r.exitCode ?? (r.ok === false ? 1 : 0),
    single: !!r.single,
  };
}

let engine = null;
onmessage = async ({ data }) => {
  const { lang, code, id } = data;
  sink = [];
  try {
    if (!engine) {
      status("Scarico e avvio il " + (data.what || "runtime") + "…");
      const t0 = performance.now();
      engine = await ENGINES[lang]();
      sink = []; // drop start-up banners
      status(`Avviato in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
    }
    const t1 = performance.now();
    const r = norm(await engine(code));
    const printed = sink.map(([s, t]) => s === "out" ? t : "").join(""), errs = sink.map(([s, t]) => s === "err" ? t : "").join("");
    say("done", { id, stdout: r.stdout + printed, stderr: [r.stderr, errs].filter(Boolean).join("\n"), exitCode: r.exitCode, single: r.single, ms: performance.now() - t1 });
  } catch (e) {
    say("done", { id, stdout: sink.map(([s, t]) => s === "out" ? t : "").join(""), stderr: String((e && e.message) || e), exitCode: -1, crashed: true, single: true });
  } finally { sink = null; }
};
