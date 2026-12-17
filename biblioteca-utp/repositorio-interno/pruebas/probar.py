import json, os, subprocess, sys, time
# Correos de prueba por variables de entorno (no se publican): RI_CORREO_ADMIN y RI_CORREO_LECTOR
ADMIN = os.environ["RI_CORREO_ADMIN"]; LECTOR = os.environ["RI_CORREO_LECTOR"]
from playwright.sync_api import sync_playwright

RAIZ = os.environ.get("RI_RAIZ", os.path.abspath(os.path.join(os.path.dirname(__file__), "../../..")))
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", RAIZ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = "http://localhost:8765/biblioteca-utp/repositorio-interno/"
AXE = open(os.environ.get("RI_AXE", "axe.min.js")).read()
REGLAS = "['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']"
res = []
def ok(n, c, e=""): res.append((n, bool(c), e))
def axe(pg):
    if not pg.evaluate("!!window.axe"): pg.evaluate(AXE)
    return pg.evaluate("async()=>{const r=await axe.run(document,{runOnly:" + REGLAS + "});return r.violations.map(v=>v.id+':'+v.nodes.length+':'+v.nodes[0].target)}")
def entrar(pg, rol="admin"):
    correo = {"admin": ADMIN, "lector": LECTOR}[rol]
    pg.fill("#sCorreo", correo)
    pg.click("#formSesion button[type=submit]")
    pg.wait_for_selector("#tarjetasEquipos", state="visible")

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for esquema in ["light", "dark"]:
            ctx = b.new_context(color_scheme=esquema, viewport={"width": 1280, "height": 900})
            pg = ctx.new_page()
            errores, externas = [], []
            pg.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning") else None)
            pg.on("pageerror", lambda e: errores.append(str(e)))
            pg.on("request", lambda r: externas.append(r.url) if not r.url.startswith("http://localhost:8765") else None)
            pg.goto(URL, wait_until="networkidle")
            ok(f"[{esquema}] carga sin errores de consola ni CSP", not errores, "; ".join(errores)[:300])
            ok(f"[{esquema}] ninguna petición externa", not externas, ", ".join(externas)[:200])
            ok(f"[{esquema}] fuentes CRIE cargadas", pg.evaluate("document.fonts.check('16px \"Noto Sans\"') && document.fonts.check('bold 16px \"Atkinson Hyperlegible\"')"))
            ok(f"[{esquema}] cuadro de sesión abierto al entrar", pg.is_visible("#dlgSesion"))
            ok(f"[{esquema}] contenido oculto antes de iniciar sesión", not pg.is_visible("#contenido") and not pg.is_visible("#menu"))
            v = axe(pg); ok(f"[{esquema}] axe en el cuadro de sesión", not v, ", ".join(v))
            if esquema == "light":
                pg.screenshot(path=os.path.join(os.path.dirname(__file__), "sesion.png"))
                ok("foco inicial en el correo", pg.evaluate("document.activeElement.id") == "sCorreo")
                pg.keyboard.press("Escape")
                ok("Escape no salta el inicio de sesión", pg.is_visible("#dlgSesion"))
                pg.fill("#sCorreo", "alguien@gmail.com"); pg.click("#formSesion button[type=submit]")
                ok("rechaza correo que no es de la UTP", "no es de la UTP" in pg.inner_text("#sError") and pg.is_visible("#dlgSesion"))
            entrar(pg)
            ok(f"[{esquema}] tras iniciar sesión aparecen los 8 equipos", pg.is_visible("#tarjetasEquipos") and pg.locator(".tarjeta-equipo").count() == 8)
            if esquema == "light":
                ok("administrador: saludo y perfil", pg.inner_text("#saludo") == "Hola, Mauricio" and pg.inner_text("#perfil") == "Perfil: Administrador", pg.inner_text("#perfil"))
                ok("6 botones circulares para administrador", pg.locator(".circulo:visible").count() == 6)
                ok("10 carpetas generales (18 menos las 8 de equipos)", pg.locator("#otrasCarpetas .carpeta").count() == 10)
                pg.screenshot(path=os.path.join(os.path.dirname(__file__), "escritorio.png"), full_page=True)
                pg.click(".tarjeta-equipo >> nth=5")
                ok("administrador entra directo al equipo SEBIC", pg.is_visible("#v-equipo") and pg.inner_text("#t-equipo") == "SEBIC")
                pg.click("#eSubir")
                ok("subir desde el equipo preselecciona su carpeta", pg.input_value("#cSerie") == "124000.04.02")
                pg.click("#btnValidar")
                ok("revisar avisa lo que falta", "Te falta" in pg.inner_text("#cMsg"))
                pg.select_option("#cTipo", index=1); pg.fill("#cTitulo", "Documento simulado"); pg.fill("#cFecha", "2026-12-16")
                pg.fill("#cDep", "Dependencia simulada"); pg.select_option("#cNivel", index=1)
                pg.click("#btnValidar")
                ok("ficha completa reconocida", "Todo listo" in pg.inner_text("#cMsg"))
                pg.click("#menu button[data-vista='inicio']")
                pg.click(".circulo[data-ir='carpetas']")
                ok("botón circular lleva a Carpetas", pg.is_visible("#v-carpetas"))
                for vista in ["buscar", "carpetas", "subir", "historial", "informes", "config", "ayuda", "inicio"]:
                    pg.click(f"#menu button[data-vista='{vista}']")
                    ok(f"vista {vista} visible", pg.is_visible(f"#v-{vista}"))
                pg.click("#btnSalir")
                ok("cerrar sesión vuelve al cuadro y oculta el contenido", pg.is_visible("#dlgSesion") and not pg.is_visible("#contenido"))
                entrar(pg, "lector")
                ok("perfil equipo BIC: sin subir ni configurar", pg.locator(".circulo:visible").count() == 3 and not pg.is_visible("#menu button[data-vista='config']"))
                pg.click(".tarjeta-equipo >> nth=5")
                ok("equipo no autorizado: figura animada y nota de acceso no permitido", pg.is_visible("#dlgDenegado") and pg.is_visible(".candado") and pg.locator(".candado .mano").count() == 0 and "Solicita el acceso al administrador" in pg.inner_text("#dlgDenegado") and not pg.is_visible("#v-equipo"))
                ok("el candado se ríe (animado)", pg.evaluate("getComputedStyle(document.querySelector('.candado .cuerpo')).animationName") == "risa")
                pg.screenshot(path=os.path.join(os.path.dirname(__file__), "denegado.png"))
                v = axe(pg); ok("axe en el aviso de acceso restringido", not v, ", ".join(v))
                pg.click("#dCerrar")
                pg.click(".tarjeta-equipo >> nth=0")
                ok("perfil equipo BIC: sin botón subir en el equipo", pg.is_visible("#v-equipo") and not pg.is_visible("#eSubir"))
                ok("sin almacenamiento local ni cookies", pg.evaluate("localStorage.length===0 && sessionStorage.length===0 && document.cookie===''"))
                pg.click("#btnSalir")
                pg.fill("#sCorreo", "otra.persona@utp.edu.co"); pg.click("#formSesion button[type=submit]")
                pg.wait_for_timeout(400)
                ok("correo UTP no autorizado: no entra y se le pide solicitar acceso", pg.is_visible("#dlgSesion") and "no tiene acceso" in pg.inner_text("#sError") and not pg.is_visible("#contenido"), pg.inner_text("#sError"))
                entrar(pg, "lector")
                ok("usuario de prueba entra como Equipo de la biblioteca con saludo Richard", pg.inner_text("#saludo") == "Hola, Richard" and pg.inner_text("#perfil") == "Perfil: Equipo de la biblioteca", pg.inner_text("#saludo") + " / " + pg.inner_text("#perfil"))
                abiertos = pg.locator(".tarjeta-equipo", has_text="Tienes acceso").count()
                ok("usuario de prueba: 4 equipos abiertos y 4 restringidos", abiertos == 4 and pg.locator(".tarjeta-equipo", has_text="Sin acceso").count() == 4, str(abiertos))
                ok("los correos autorizados no aparecen en el código", LECTOR.split("@")[0] not in pg.content())
                pg.click("#btnSalir")
                ok("el correo del administrador no aparece en el código", ADMIN.split("@")[0] not in pg.content())
                entrar(pg)
            else:
                pg.screenshot(path=os.path.join(os.path.dirname(__file__), "oscuro.png"))
            viol = []
            pg.click("#menu button[data-vista='inicio']")
            viol += ["inicio/" + x for x in axe(pg)]
            pg.click(".tarjeta-equipo >> nth=0")
            viol += ["equipo/" + x for x in axe(pg)]
            for vista in ["buscar", "carpetas", "subir", "historial", "informes", "config", "ayuda"]:
                pg.click(f"#menu button[data-vista='{vista}']")
                viol += [vista + "/" + x for x in axe(pg)]
            ok(f"[{esquema}] axe-core WCAG 2.2 AA sin violaciones en todas las vistas", not viol, ", ".join(viol)[:400])
            ctx.close()
        ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
        pedidas = []; pg.on("request", lambda r: pedidas.append(r.url))
        pg.goto(URL, wait_until="load")
        ok("carrusel: las fotos 3 y 4 no se descargan al abrir", not any("banner-sala-3" in u or "banner-sala-4" in u for u in pedidas))
        pg.keyboard.type(ADMIN); pg.keyboard.press("Enter")
        pg.wait_for_selector("#tarjetasEquipos", state="visible")
        pg.focus(".tarjeta-equipo >> nth=0"); pg.keyboard.press("Enter")
        ok("solo con teclado: ingresar y abrir un equipo", pg.is_visible("#v-equipo"))
        ctx.close()
        ctx = b.new_context(viewport={"width": 360, "height": 800})
        pg = ctx.new_page(); pg.goto(URL, wait_until="networkidle")
        pg.screenshot(path=os.path.join(os.path.dirname(__file__), "movil-sesion.png"))
        entrar(pg)
        ok("sin desplazamiento horizontal a 360 px", pg.evaluate("document.documentElement.scrollWidth") <= 360, str(pg.evaluate("document.documentElement.scrollWidth")))
        pg.screenshot(path=os.path.join(os.path.dirname(__file__), "movil.png"), full_page=True)
        b.close()
finally:
    srv.terminate()

bien = sum(1 for r in res if r[1])
for n, c, e in res: print(("OK   " if c else "FALLA"), n, ("-> " + e) if (e and not c) else "")
print(f"\n{bien} de {len(res)} pruebas correctas")
json.dump([{"prueba": n, "ok": c, "detalle": e} for n, c, e in res], open(os.path.join(os.path.dirname(__file__), "resultados.json"), "w"), ensure_ascii=False, indent=1)
