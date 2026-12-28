var HARNESS = String.raw`
import sys, io, json, traceback, builtins, os, shutil

def __fmt(e):
    line = None
    if isinstance(e, SyntaxError):
        if e.filename == "<programa>":
            line = e.lineno
    else:
        for fr in traceback.extract_tb(e.__traceback__):
            if fr.filename == "<programa>":
                line = fr.lineno
    msg = str(e)
    if isinstance(e, SyntaxError):
        msg = e.msg or msg
    return {"type": type(e).__name__, "msg": msg, "line": line}

def __canon(v):
    if isinstance(v, bool) or v is None:
        return repr(v)
    if isinstance(v, (int, float)):
        try:
            return repr(round(float(v), 6))
        except OverflowError:
            return repr(v)
    if isinstance(v, dict):
        return "{" + ", ".join(sorted(__canon(k) + ": " + __canon(x) for k, x in v.items())) + "}"
    if isinstance(v, (set, frozenset)):
        return "{" + ", ".join(sorted(__canon(x) for x in v)) + "}"
    if isinstance(v, list):
        return "[" + ", ".join(__canon(x) for x in v) + "]"
    if isinstance(v, tuple):
        return "(" + ", ".join(__canon(x) for x in v) + ")"
    return repr(v)

def __run(code, stdin_text, tests, echo=True):
    out = io.StringIO()
    it = iter(stdin_text.split("\n")) if stdin_text else iter(())
    def _input(prompt=""):
        if echo:
            out.write(str(prompt))
        try:
            v = next(it)
        except StopIteration:
            raise EOFError("el programa pidió un dato con input() y no quedan líneas en la casilla Entrada")
        if echo:
            out.write(v + "\n")
        return v
    try:
        shutil.rmtree("/w", ignore_errors=True)
        os.makedirs("/w", exist_ok=True)
        os.chdir("/w")
    except Exception:
        pass
    ns = {"__name__": "__main__", "__builtins__": builtins, "input": _input}
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = out
    sys.stderr = out
    err = None
    results = []
    try:
        try:
            exec(compile(code, "<programa>", "exec"), ns)
        except SystemExit:
            pass
        except BaseException as e:
            err = __fmt(e)
        if err is None:
            for t in tests:
                try:
                    v = eval(t, ns)
                    results.append([True, repr(v)[:2000], __canon(v)[:4000]])
                except BaseException as e:
                    results.append([False, type(e).__name__ + ": " + str(e), ""])
    finally:
        sys.stdout, sys.stderr = old_out, old_err
    return json.dumps({"out": out.getvalue()[:20000], "err": err, "res": results})
`;
if (typeof module !== "undefined") module.exports = HARNESS;
