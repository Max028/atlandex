/*!
 * vb-worker.js — VB.NET compiler Web Worker.
 *
 * Boots the .NET WebAssembly runtime and the real Roslyn VB compiler in the
 * worker thread, then compiles/runs VB.NET on request. Because the runtime lives
 * here, the page's main thread never blocks while the compiler runs.
 *
 * Loaded by `vb-compiler.js` through `importScripts()` from a bootstrap worker
 * (a cross-origin `new Worker(<cdn url>)` is not allowed, so the loader cannot
 * point at this file directly). It must stay a *classic* script: the .NET
 * runtime only recognises the worker host when `importScripts` exists.
 *
 * Protocol (main -> worker):
 *   { type: 'compile', id, source, stdin }
 * Protocol (worker -> main):
 *   { type: 'ready' }                      runtime is up, compiles can start
 *   { type: 'fatal', message }             boot failed; the worker is useless
 *   { type: 'result', id, json }           JSON result from VbRunner.RunVb
 *   { type: 'error',  id, message }        the interop call itself threw
 */
'use strict';

var DEFAULT_BASE_URL = 'https://cdn.jsdelivr.net/npm/@live-codes/vb-wasm/';

// Set by the bootstrap snippet in vb-compiler.js before this file is imported.
var baseUrl = (String(self.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '')) + '/';

// dotnet.js decides whether this worker owns the runtime ("sidecar") or is just
// a .NET worker thread. It only infers sidecar mode when no `onmessage` handler
// exists yet — and we assign one below — so declare it up front.
self.dotnetSidecar = true;

// Grouped by containing type, i.e. { VbRunner: { RunVb } }, once booted.
var runner = null;
var queue = [];

self.onmessage = function (event) {
    var message = event.data || {};
    if (message.type !== 'compile') return;
    if (runner) compile(message);
    else queue.push(message);
};

function text(value) {
    return value == null ? '' : String(value);
}

function compile(message) {
    try {
        runner.RunVb(text(message.source), text(message.stdin)).then(
            function (json) {
                self.postMessage({ type: 'result', id: message.id, json: json });
            },
            function (err) {
                self.postMessage({
                    type: 'error',
                    id: message.id,
                    message: String((err && err.stack) || err),
                });
            },
        );
    } catch (err) {
        self.postMessage({
            type: 'error',
            id: message.id,
            message: String((err && err.stack) || err),
        });
    }
}

(async function boot() {
    try {
        // webpackIgnore / @vite-ignore: the URL is resolved at runtime against
        // `baseUrl`, which normally points at a CDN, so bundlers must not touch it.
        var dotnetModule = await import(
            /* webpackIgnore: true, @vite-ignore */ baseUrl + '_framework/dotnet.js'
        );
        var runtime = await dotnetModule.dotnet.withDiagnosticTracing(false).create();
        var config = runtime.getConfig();
        var exports = await runtime.getAssemblyExports(config.mainAssemblyName);
        // runMain() calls VbRunner.Main(), which loads the reference assemblies
        // embedded in the app assembly, but — unlike dotnet.run() — leaves the
        // runtime alive so later compiles work.
        await runtime.runMain();
        runner = exports.VbRunner;
        self.postMessage({ type: 'ready' });
        queue.splice(0).forEach(compile);
    } catch (err) {
        self.postMessage({
            type: 'fatal',
            message: String((err && err.stack) || err),
        });
    }
})();
