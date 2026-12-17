import os, subprocess, sys, time, json, statistics
ADMIN = os.environ["RI_CORREO_ADMIN"]
from playwright.sync_api import sync_playwright
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8767", "-d", os.environ.get("RI_RAIZ", os.path.abspath(os.path.join(os.path.dirname(__file__), "../../..")))], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = "http://localhost:8767/biblioteca-utp/repositorio-interno/"
out = {}
def medir(perfil, red):
    with sync_playwright() as p:
        b = p.chromium.launch(); filas = []
        for _ in range(5):
            ctx = b.new_context(viewport={"width": 1280, "height": 800}); pg = ctx.new_page()
            cdp = ctx.new_cdp_session(pg); cdp.send("Network.enable"); cdp.send("Network.setCacheDisabled", {"cacheDisabled": True})
            if red: cdp.send("Network.emulateNetworkConditions", red)
            total = [0]; cdp.on("Network.loadingFinished", lambda e: total.__setitem__(0, total[0] + e["encodedDataLength"]))
            t0 = time.perf_counter(); pg.goto(URL, wait_until="commit"); pg.wait_for_selector("#dlgSesion", state="visible"); t_dlg = time.perf_counter() - t0
            nav = pg.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];return {dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd}})()")
            pg.wait_for_load_state("load"); nav = pg.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];return {dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd}})()")
            pg.fill("#sCorreo", ADMIN); t1 = time.perf_counter(); pg.click("#formSesion button[type=submit]"); pg.wait_for_selector("#tarjetasEquipos", state="visible"); t_login = time.perf_counter() - t1
            pg.wait_for_load_state("networkidle")
            t2 = time.perf_counter(); pg.click("#menu button[data-vista='carpetas']"); pg.wait_for_selector("#v-carpetas", state="visible"); t_vista = time.perf_counter() - t2
            filas.append({"dcl": nav["dcl"], "load": nav["load"], "dialogo": t_dlg * 1000, "login": t_login * 1000, "vista": t_vista * 1000, "kb": total[0] / 1024})
            ctx.close()
        b.close()
    out[perfil] = {k: round(statistics.median(f[k] for f in filas)) for k in filas[0]}
medir("local_sin_limite", None)
medir("4G_lenta", {"offline": False, "latency": 150, "downloadThroughput": 1.6e6 / 8, "uploadThroughput": 750e3 / 8})
srv.terminate()
print(json.dumps(out, indent=1)); json.dump(out, open("desempeno.json", "w"), indent=1)
