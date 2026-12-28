/* Python real (Pyodide) fuera del hilo principal. Se descarga de este mismo sitio; NumPy, pandas y otros paquetes, del CDN oficial. */
const BASE = new URL("../../vendor/pyodide/", self.location.href).href;
importScripts("harness.js", BASE + "pyodide.js");
const ready = (async () => {
  const py = await loadPyodide({ indexURL: BASE });
  py.runPython(HARNESS);
  return py;
})();
ready.then(() => postMessage({ type: "ready" }), e => postMessage({ type: "fail", msg: String(e && e.message || e) }));
const HEAVY = { numpy: "numpy", pandas: "pandas", sklearn: "scikit-learn", scipy: "scipy", sqlite3: "sqlite3" };
const loaded = new Set();
onmessage = async ev => {
  const { id, code, stdin, tests, echo, pre } = ev.data;
  let r;
  try {
    const py = await ready;
    const src = (pre || "") + "\n" + code;
    let need = [];
    try { need = py.pyodide_py.code.find_imports(src).toJs().filter(n => HEAVY[n] && !loaded.has(n)); } catch (e) { need = []; }
    if (need.length) {
      postMessage({ type: "pkg", id, names: need.map(n => HEAVY[n]) });
      await py.loadPackagesFromImports(src, { messageCallback: () => {}, errorCallback: () => {} });
      need.forEach(n => loaded.add(n));
      postMessage({ type: "pkgdone", id });
    }
    const run = py.globals.get("__run");
    const t = py.toPy(tests || []);
    r = JSON.parse(run(code, stdin || "", t, echo !== false, pre || ""));
    t.destroy();
  } catch (e) {
    r = { out: "", err: { type: "Error", msg: String(e && e.message || e), line: null }, res: [] };
  }
  postMessage({ type: "done", id, r });
};
