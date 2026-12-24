/*!
 * vb-compiler.js — VB.NET in the browser via .NET WebAssembly.
 *
 * A self-contained loader for the `vb-wasm` bundle. It boots the .NET
 * WebAssembly runtime plus the real Roslyn VB compiler
 * (`Microsoft.CodeAnalysis.VisualBasic`) and runs VB.NET source, returning the
 * program's console output.
 *
 * The bundle is located by `baseUrl` — normally a CDN such as jsDelivr:
 *
 *     const runner = VbRunner.create({
 *       baseUrl: 'https://cdn.jsdelivr.net/npm/@live-codes/vb-wasm@0.1.0/',
 *     });
 *     const { ok, output, errors, warnings } = await runner.run(code, stdin);
 *
 * Usage:
 *
 *   <script src="https://cdn.jsdelivr.net/npm/@live-codes/vb-wasm@0.1.0/vb-compiler.js"></script>
 *   <script>
 *     VbRunner.run('Module P\n  Sub Main()\n    Console.WriteLine("hi")\n  End Sub\nEnd Module')
 *       .then((r) => console.log(r.output));
 *   </script>
 *
 * There is no DOM access outside a window scope, so the same file also works
 * from a Web Worker (`importScripts(...)`) and from a bundler:
 *
 *   // worker.js
 *   importScripts('https://cdn.jsdelivr.net/npm/@live-codes/vb-wasm@0.1.0/vb-compiler.js');
 *   const runner = VbRunner.create({ baseUrl: 'https://cdn.jsdelivr.net/npm/@live-codes/vb-wasm@0.1.0/' });
 *   const result = await runner.run(code, stdin);
 *   postMessage(result);
 *
 * Where it runs:
 *   - In a window, compilation is delegated to a Web Worker so the UI keeps
 *     painting (a fresh runtime per worker, restarted if a compile ever stalls).
 *   - Anywhere else (typically already inside a Web Worker) the runtime is
 *     created on the current thread, because spawning a nested worker is not
 *     portable. `worker: true|false` forces either mode.
 *
 * The result object is `{ ok, output, errors[], warnings[] }`, where each
 * diagnostic is `{ id, message, severity, line, column }`.
 */
(function (global, factory) {
    var api = factory(global);
    if (typeof module === 'object' && module && module.exports) module.exports = api;
    if (global) global.VbRunner = global.VbRunner || api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function (global) {
    'use strict';

    var DEFAULT_BASE_URL = 'https://cdn.jsdelivr.net/npm/@live-codes/vb-wasm/';
    var DEFAULT_BOOT_TIMEOUT_MS = 120000;
    var DEFAULT_RUN_TIMEOUT_MS = 120000;

    var hasWindow = typeof window !== 'undefined' && typeof document !== 'undefined';

    // Captured while this script is evaluating, so `<script src=".../vb-compiler.js">`
    // locates the bundle with no configuration. Null in workers and modules.
    var scriptBaseUrl = null;
    if (hasWindow) {
        try {
            var scriptElement = document.currentScript;
            if (scriptElement && scriptElement.src) {
                scriptBaseUrl = scriptElement.src.replace(/[^/]*$/, '');
            }
        } catch (err) {
            scriptBaseUrl = null;
        }
    }

    // `baseUrl` is consumed from inside a blob: worker, where a relative URL would
    // resolve against the blob itself, so make it absolute up front.
    function toBaseUrl(url) {
        var value = String(url);
        var href = hasWindow
            ? document.baseURI
            : typeof location !== 'undefined'
                ? location.href
                : null;
        if (href) {
            try {
                value = new URL(value, href).href;
            } catch (err) {
                // Not resolvable (e.g. a custom scheme); use it verbatim.
            }
        }
        return value.replace(/\/+$/, '') + '/';
    }

    function text(value) {
        return value == null ? '' : String(value);
    }

    function toError(err, fallbackMessage) {
        return err instanceof Error ? err : new Error(err ? String(err) : fallbackMessage);
    }

    function parseResult(json) {
        return typeof json === 'string' ? JSON.parse(json) : json;
    }

    function withTimeout(promise, ms, message) {
        if (!ms) return promise;
        return new Promise(function (resolve, reject) {
            var timer = setTimeout(function () {
                reject(new Error(message));
            }, ms);
            promise.then(
                function (value) {
                    clearTimeout(timer);
                    resolve(value);
                },
                function (err) {
                    clearTimeout(timer);
                    reject(err);
                },
            );
        });
    }

    // Bundlers must leave this URL alone: it is resolved against `baseUrl`, which
    // usually points at a CDN.
    function importModule(url) {
        return import(/* webpackIgnore: true, @vite-ignore */ url);
    }

    /* ------------------------------------------------------------------ *
     * Worker runner — boots the runtime off the main thread.
     * ------------------------------------------------------------------ */

    function createWorkerRunner(config) {
        var worker = null;
        var blobUrl = null;
        var readyPromise = null;
        var resolveReady = null;
        var rejectReady = null;
        var pending = {};
        var nextId = 1;
        var booted = false;
        var disposed = false;

        function settleReady(err) {
            var resolve = resolveReady;
            var reject = rejectReady;
            resolveReady = null;
            rejectReady = null;
            if (!resolve) return;
            if (err) reject(err);
            else resolve();
        }

        function rejectPending(err) {
            Object.keys(pending).forEach(function (id) {
                var entry = pending[id];
                clearTimeout(entry.timer);
                entry.reject(err);
            });
            pending = {};
        }

        function stop(err) {
            if (worker) {
                worker.terminate();
                worker = null;
            }
            if (blobUrl) {
                try {
                    URL.revokeObjectURL(blobUrl);
                } catch (revokeError) {
                    // Nothing useful to do; the URL is garbage collected with the page.
                }
                blobUrl = null;
            }
            readyPromise = null;
            booted = false;
            resolveReady = null;
            rejectReady = null;
            if (err) rejectPending(err);
        }

        function settlePending(id, err, json) {
            var entry = pending[id];
            if (!entry) return;
            delete pending[id];
            clearTimeout(entry.timer);
            if (err) entry.reject(err);
            else entry.resolve(parseResult(json));
        }

        function onMessage(event) {
            var message = event.data || {};
            if (message.type === 'ready') {
                settleReady(null);
            } else if (message.type === 'fatal') {
                settleReady(new Error('The VB.NET compiler failed to start: ' + message.message));
            } else if (message.type === 'result') {
                settlePending(message.id, null, message.json);
            } else if (message.type === 'error') {
                settlePending(message.id, new Error(message.message));
            }
        }

        function onError(event) {
            var reason = event && (event.message || event.type);
            var err = new Error('The VB.NET compiler worker crashed' + (reason ? ': ' + reason : '.'));
            settleReady(err);
            stop(err);
            if (event && typeof event.preventDefault === 'function') event.preventDefault();
        }

        function spawn() {
            // A cross-origin worker script cannot be passed to `new Worker()` directly,
            // so bootstrap a same-origin blob that pulls the real worker in.
            var bootstrap =
                'self.baseUrl = ' + JSON.stringify(config.baseUrl) + ';\n' +
                'self.dotnetSidecar = true;\n' +
                'importScripts(' + JSON.stringify(config.workerUrl) + ');\n';
            blobUrl = URL.createObjectURL(new Blob([bootstrap], { type: 'text/javascript' }));
            worker = new Worker(blobUrl);
            worker.onmessage = onMessage;
            worker.onerror = onError;
        }

        function boot() {
            return withTimeout(
                new Promise(function (resolve, reject) {
                    resolveReady = resolve;
                    rejectReady = reject;
                    try {
                        spawn();
                    } catch (err) {
                        // e.g. a Content-Security-Policy that forbids `blob:` workers.
                        reject(toError(err, 'Could not start the VB.NET compiler worker.'));
                    }
                }),
                config.bootTimeout,
                'Timed out downloading or starting the VB.NET compiler.',
            ).then(
                function () {
                    booted = true;
                },
                function (err) {
                    stop(null);
                    throw err;
                },
            );
        }

        function init() {
            if (disposed) return Promise.reject(new Error('This VB.NET runner has been disposed.'));
            if (booted) return Promise.resolve();
            if (!readyPromise) readyPromise = boot();
            return readyPromise;
        }

        function compile(source, stdin) {
            var id = nextId++;
            return new Promise(function (resolve, reject) {
                var timer = setTimeout(function () {
                    delete pending[id];
                    // A runtime that never answered is not worth keeping around:
                    // drop it so the next run boots a fresh one.
                    var err = new Error('Timed out waiting for the VB.NET compiler. The runtime was restarted.');
                    stop(err);
                    reject(err);
                }, config.runTimeout);
                pending[id] = { resolve: resolve, reject: reject, timer: timer };
                try {
                    worker.postMessage({
                        type: 'compile',
                        id: id,
                        source: text(source),
                        stdin: text(stdin),
                    });
                } catch (err) {
                    clearTimeout(timer);
                    delete pending[id];
                    reject(toError(err, 'Failed to reach the VB.NET compiler worker.'));
                }
            });
        }

        return {
            get ready() {
                return booted;
            },
            init: init,
            run: function (source, stdin) {
                return init().then(function () {
                    return compile(source, stdin);
                });
            },
            restart: function () {
                stop(null);
                return init();
            },
            dispose: function () {
                disposed = true;
                stop(null);
            },
        };
    }

    /* ------------------------------------------------------------------ *
     * Inline runner — boots the runtime on the current thread.
     * ------------------------------------------------------------------ */

    function createInlineRunner(config) {
        var runner = null;
        var bootPromise = null;
        var disposed = false;

        function startRuntime() {
            // Make dotnet.js treat this worker as the owner of the runtime
            // ("sidecar") rather than a .NET worker thread. dotnet.js only infers
            // this when no `onmessage` handler exists yet, which we cannot rely on.
            if (!hasWindow) global.dotnetSidecar = true;
            return importModule(config.baseUrl + '_framework/dotnet.js').then(function (dotnetModule) {
                return dotnetModule.dotnet.withDiagnosticTracing(false).create();
            }).then(function (runtime) {
                var runtimeConfig = runtime.getConfig();
                return runtime.getAssemblyExports(runtimeConfig.mainAssemblyName).then(function (exports) {
                    return runtime.runMain().then(function () {
                        runner = exports.VbRunner;
                    });
                });
            });
        }

        function boot() {
            if (!bootPromise) {
                bootPromise = startRuntime().catch(function (err) {
                    bootPromise = null;
                    throw err;
                });
            }
            return bootPromise;
        }

        return {
            get ready() {
                return !!runner;
            },
            init: function () {
                if (disposed) return Promise.reject(new Error('This VB.NET runner has been disposed.'));
                return boot().then(function () {});
            },
            run: function (source, stdin) {
                if (disposed) return Promise.reject(new Error('This VB.NET runner has been disposed.'));
                return boot().then(function () {
                    return withTimeout(
                        runner.RunVb(text(source), text(stdin)),
                        config.runTimeout,
                        'Timed out waiting for the VB.NET compiler.',
                    );
                }).then(parseResult);
            },
            restart: function () {
                // The .NET runtime cannot be torn down and re-created on the same
                // thread, so restarting only exists in worker mode.
                return Promise.reject(new Error('restart() is only available when running in a Web Worker.'));
            },
            dispose: function () {
                disposed = true;
            },
        };
    }

    /* ------------------------------------------------------------------ *
     * Public API
     * ------------------------------------------------------------------ */

    function createVbRunner(options) {
        var opts = options || {};
        var config = {
            baseUrl: toBaseUrl(opts.baseUrl || global.VbWasmBaseUrl || scriptBaseUrl || DEFAULT_BASE_URL),
            bootTimeout: opts.bootTimeout == null ? DEFAULT_BOOT_TIMEOUT_MS : opts.bootTimeout,
            runTimeout: opts.runTimeout == null ? DEFAULT_RUN_TIMEOUT_MS : opts.runTimeout,
        };
        config.workerUrl = opts.workerUrl || config.baseUrl + 'vb-worker.js';

        var useWorker = typeof opts.worker === 'boolean'
            ? opts.worker
            : hasWindow && typeof Worker === 'function';
        var impl = useWorker ? createWorkerRunner(config) : createInlineRunner(config);

        return {
            baseUrl: config.baseUrl,
            get ready() {
                return impl.ready;
            },
            init: function () {
                return impl.init();
            },
            run: function (source, stdin) {
                return impl.run(source, stdin);
            },
            restart: function () {
                return impl.restart();
            },
            dispose: function () {
                impl.dispose();
            },
        };
    }

    // The lazily created runner behind the shorthand API (`VbRunner.run(...)`).
    var defaultOptions = {};
    var defaultRunner = null;

    function getDefaultRunner() {
        if (!defaultRunner) defaultRunner = createVbRunner(defaultOptions);
        return defaultRunner;
    }

    var api = {
        create: createVbRunner,

        get baseUrl() {
            return defaultRunner ? defaultRunner.baseUrl : defaultOptions.baseUrl;
        },
        set baseUrl(value) {
            if (defaultRunner) throw new Error('baseUrl must be set before the first run.');
            defaultOptions.baseUrl = value;
        },

        get ready() {
            return defaultRunner ? defaultRunner.ready : false;
        },
        init: function () {
            return getDefaultRunner().init();
        },
        run: function (source, stdin) {
            return getDefaultRunner().run(source, stdin);
        },
        restart: function () {
            return getDefaultRunner().restart();
        },
        dispose: function () {
            if (defaultRunner) getDefaultRunner().dispose();
        },
    };

    return api;
});
