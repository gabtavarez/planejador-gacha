"""Scanner de materiais do Wuthering Waves (bolsa > materiais). Passa item por item com o controle virtual (direcional) e lê nome e quantidade.
Resultado em ww_inv.json e na área de transferência ({'inv': {nome: quantidade}}). v1 experimental: capturas em ww_debug quando não acha a quantidade."""
import json, os, re, time
import numpy as np
import sp_scanner as S
import ww_scanner as W
import ww_echoes as E

OUT = os.path.join(S.HERE, 'ww_inv.json')
PANEL = (.66, .08, .99, .42)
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

def press(d, hold=.1):
    S.key('E', hold, 'pad:' + d)

def quick():
    """Espera só o texto do painel (nome e 'Possui N') parar de mudar; ignora a imagem animada do item."""
    time.sleep(.1); a, _m = S.grab(); H, W = a.shape[:2]
    sl = (slice(int(H * .10), int(H * .42), 3), slice(int(W * .68), int(W * .84), 3))
    last = a[sl].astype(np.int16)
    for _i in range(5):
        time.sleep(.07); b, _m = S.grab(); cur = b[sl].astype(np.int16)
        if int((np.abs(cur - last).max(axis=2) > 25).sum()) < 12: return b
        last = cur; a = b
    return a

def step_right(before):
    """Direcional pra direita; o jogo continua na linha de baixo sozinho. None = a grade não mexeu (fim da lista)."""
    for _t in range(2):
        press('RIGHT'); t0 = time.time()
        while time.time() - t0 < .8:
            time.sleep(.05); a, _m = S.grab()
            if E.grid_moved(before, a): return a
    return None

def run_inventory():
    print('Escaneando materiais (Wuthering Waves)... (F10 cancela)')
    time.sleep(1.0)
    if not S.OCR: print('OCR do Windows indisponível.'); return
    try: S.sp_pad.get_pad(); time.sleep(2.5)
    except Exception: pass
    print('  Comece com o 1º item (canto superior esquerdo) da aba de materiais selecionado.')
    out = {}; t0 = time.time(); miss = 0; n = 0; prev = None; wrap = 0
    total = E.total_of(S.grab()[0])
    print(f'  Casas na bolsa: {total or "?"}.')
    press('RIGHT'); time.sleep(.4); press('LEFT'); time.sleep(.5)     # acorda o controle e volta ao 1º item
    a = quick()
    while True:
        if S.stop_requested(): print('Cancelado.'); break
        name, qty, lines = read_item(a); n += 1
        if name and name in out and name != prev:        # voltou a um item já lido (que não é a pilha ao lado): o jogo deu a volta na lista
            wrap += 1
            if wrap >= 2: print('  Voltou ao começo da lista: fim.'); break
        else: wrap = 0
        prev = name
        if name and qty is not None:
            if name not in out: print(f'  {len(out) + 1}: {name} x{qty}')   # "Possui N" já é o total (pilhas repetidas contam uma vez)
            out[name] = qty
        elif name:
            miss += 1
            if miss <= 3: W.dump(a, 'material_sem_quantidade', [lines])
        if total and n >= total: print('  Todas as casas lidas.'); break
        nx = step_right(a)
        if nx is None: print('  Fim da lista.'); break
        a = quick()
    print(f'{len(out)} materiais lidos em {int(time.time() - t0)} s ({miss} sem quantidade).')
    payload = {'app': 'ww-scanner', 'v': 1, 'when': time.strftime('%Y-%m-%d %H:%M'), 'inv': out}
    open(OUT, 'w', encoding='utf-8').write(json.dumps(payload, ensure_ascii=False))
    try: S.to_clipboard(json.dumps(payload, ensure_ascii=False))
    except Exception: pass
    print('Salvo em', OUT)
