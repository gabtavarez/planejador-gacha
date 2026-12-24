"""Scanner de materiais do Wuthering Waves (bolsa > Recursos). Passa item por item com as setas do teclado e lê nome e quantidade.
Resultado em ww_inv.json e na área de transferência ({'inv': {nome: quantidade}}). v1 experimental: capturas em ww_debug quando não acha a quantidade."""
import json, os, re, time
import sp_scanner as S
import ww_scanner as W
import ww_echoes as E

OUT = os.path.join(S.HERE, 'ww_inv.json')
ARROW = {'RIGHT': 0x4D, 'LEFT': 0x4B, 'DOWN': 0x50, 'UP': 0x48}   # setas do teclado (teclas estendidas)

def arrow(name, hold=.08):
    sc = ARROW[name]
    for up in (0, 1):
        f = 0x0008 | 0x0001 | (0x0002 if up else 0)
        i = S.INPUT(type=1, u=S._U(ki=S.KI(0, sc, f, 0, None)))
        S.user32.SendInput(1, S.ctypes.byref(i), S.ctypes.sizeof(i))
        time.sleep(hold if not up else .05)

def step(name, before, tmax=1.0):
    arrow(name); t0 = time.time()
    while time.time() - t0 < tmax:
        time.sleep(.08); a, _m = S.grab()
        if E.grid_moved(before, a): return a
    return None
PANEL = (.66, .08, .99, .90)
QTY = re.compile(r'(?:possui|possu[ií]d[oa]s?|owned)\D{0,6}(\d[\d.,]*)', re.I)

def read_item(a):
    ws = W.wcrop(a, *PANEL, 2); rows = {}
    for t, x, y, w, h in ws: rows.setdefault(round(y / 22), []).append((x, t))
    lines = [' '.join(t for _x, t in sorted(r)) for _k, r in sorted(rows.items())]
    name = next((l.strip() for l in lines if len(l.strip()) > 3 and not re.match(r'^[\d\s.,+%/]+$', l.strip())), '')
    qty = None
    for l in lines:
        m = QTY.search(l)
        if m: qty = int(re.sub(r'[.,]', '', m.group(1))); break
    return name[:80], qty, lines

def run_inventory():
    print('Escaneando materiais (Wuthering Waves)... (F10 cancela)')
    time.sleep(1.0)
    if not S.OCR: print('OCR do Windows indisponível.'); return
    print('  Comece com o 1º item (canto superior esquerdo) da aba de materiais selecionado.')
    out = {}; t0 = time.time(); dup = 0; last = None; miss = 0
    time.sleep(.3)
    a, _m = S.grab()
    while True:
        if S.stop_requested(): print('Cancelado.'); break
        a = E.settle(); name, qty, lines = read_item(a)
        if name and name == last:
            dup += 1
            if dup >= 4: print('  Travou no mesmo item: fim.'); break
        else:
            dup = 0; last = name
            if name and qty is not None: out[name] = qty; print(f'  {len(out)}: {name} x{qty}')
            elif name:
                miss += 1
                if miss <= 3: W.dump(a, 'material_sem_quantidade', [lines])
        nx = step('RIGHT', a)
        if nx is None:
            b = step('DOWN', a, 1.2)
            if b is None: print('  Fim da lista.'); break
            for _j in range(8): arrow('LEFT'); time.sleep(.12)
            time.sleep(.2)
    print(f'{len(out)} materiais lidos em {int(time.time() - t0)} s ({miss} sem quantidade).')
    payload = {'app': 'ww-scanner', 'v': 1, 'when': time.strftime('%Y-%m-%d %H:%M'), 'inv': out}
    open(OUT, 'w', encoding='utf-8').write(json.dumps(payload, ensure_ascii=False))
    try: S.to_clipboard(json.dumps(payload, ensure_ascii=False))
    except Exception: pass
    print('Salvo em', OUT)
