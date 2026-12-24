"""Scanner de materiais do Wuthering Waves (bolsa > materiais). Passa item por item com o controle virtual (direcional) e lê nome e quantidade.
Resultado em ww_inv.json e na área de transferência ({'inv': {nome: quantidade}}). v1 experimental: capturas em ww_debug quando não acha a quantidade."""
import json, os, re, time
import sp_scanner as S
import ww_scanner as W
import ww_echoes as E

OUT = os.path.join(S.HERE, 'ww_inv.json')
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

def press(d, hold=.14):
    S.key('E', hold, 'pad:' + d)

def move(d, cur_name, tries=2):
    """Aperta o direcional e espera o painel mostrar outro item. Devolve (screenshot, nome) ou None se não andou."""
    for _t in range(tries):
        press(d); time.sleep(.35)
        for _i in range(4):
            a = E.settle(); n, _q, _l = read_item(a)
            if n and n != cur_name: return a, n
            time.sleep(.2)
    return None

def run_inventory():
    print('Escaneando materiais (Wuthering Waves)... (F10 cancela)')
    time.sleep(1.0)
    if not S.OCR: print('OCR do Windows indisponível.'); return
    try: S.sp_pad.get_pad(); time.sleep(2.5)
    except Exception: pass
    print('  Comece com o 1º item (canto superior esquerdo) da aba de materiais selecionado.')
    out = {}; t0 = time.time(); miss = 0
    press('RIGHT'); time.sleep(.5); press('LEFT'); time.sleep(.7)     # acorda o controle e volta ao 1º item
    a = E.settle(); name, qty, lines = read_item(a)
    while True:
        if S.stop_requested(): print('Cancelado.'); break
        if name and qty is not None:
            if name not in out: print(f'  {len(out) + 1}: {name} x{qty}')
            out[name] = qty
        elif name:
            miss += 1
            if miss <= 3: W.dump(a, 'material_sem_quantidade', [lines])
        nx = move('RIGHT', name)
        if nx is None:                       # fim da linha: desce e volta ao começo
            nx = move('DOWN', name)
            if nx is None: print('  Fim da lista.'); break
            for _j in range(8): press('LEFT', .1); time.sleep(.15)
            a = E.settle(); n2, _q, _l = read_item(a)
            if n2 and n2 != nx[1]: nx = (a, n2)       # a linha de baixo começa em outro item que o da descida
        a, name = nx; name, qty, lines = read_item(a)
    print(f'{len(out)} materiais lidos em {int(time.time() - t0)} s ({miss} sem quantidade).')
    payload = {'app': 'ww-scanner', 'v': 1, 'when': time.strftime('%Y-%m-%d %H:%M'), 'inv': out}
    open(OUT, 'w', encoding='utf-8').write(json.dumps(payload, ensure_ascii=False))
    try: S.to_clipboard(json.dumps(payload, ensure_ascii=False))
    except Exception: pass
    print('Salvo em', OUT)
