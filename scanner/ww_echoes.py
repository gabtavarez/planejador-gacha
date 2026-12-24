"""Scanner de ecos do Wuthering Waves (bolsa de Ecos). Seleciona cada eco com o controle virtual e lê o painel da direita.
Resultado em ww_echoes.json e na área de transferência. v1: ainda sem o set (só nome, custo, nível, atributos). Capturas em ww_debug."""
import json, os, re, time
import numpy as np
from PIL import Image
import sp_scanner as S
import ww_scanner as W

OUT = os.path.join(S.HERE, 'ww_echoes.json')
PANEL = (.66, .08, .99, .90)          # painel de detalhes do eco (direita)
MIN_LV = [0]   # nível mínimo do eco a ler (configurado na janela); a bolsa deve estar ordenada por nível
VAL = re.compile(r'^[+]?\d[\d.,]*%?$')

def read_panel(a):
    ws = W.wcrop(a, *PANEL, 2)
    rows = {}
    for t, x, y, w, h in ws: rows.setdefault(round(y / 22), []).append((x, t))
    lines = [sorted(r) for _k, r in sorted(rows.items())]
    e = {'stats': []}; head = []
    for ln in lines:
        txt = ' '.join(t for _x, t in ln)
        m = re.search(r'\+\s?(\d{1,2})\b', txt)
        if m and 'lv' not in e and not e['stats']: e['lv'] = int(m.group(1))
        m = re.search(r'Equipado por\s+(.+)', txt, re.I)
        if m: e['by'] = m.group(1).strip(); continue
        m = re.search(r'COST\s*(\d)', txt, re.I)
        if m: e['cost'] = int(m.group(1)); continue
        if ln and VAL.match(ln[-1][1].replace(' ', '')) and len(ln) >= 2:
            lab = ' '.join(t for _x, t in ln[:-1]).strip(); val = ln[-1][1]
            lab = re.sub(r'^[^A-Za-zÀ-ÿ]+', '', lab); lab = re.sub(r'^[A-Za-z]\s+(?=[A-ZÀ-Ú])', '', lab)
            if len(lab) >= 2 and not re.match(r'^[+\d]', lab) and not re.search(r'habilidade', lab, re.I): e['stats'].append([lab, val])
        elif not e['stats'] and 'lv' not in e and len(txt) > 3: head.append(txt)
    e['n'] = ' '.join(head)[:80]
    return e

def key_of(e): return json.dumps([e.get('n'), e.get('lv'), e.get('cost'), e.get('stats'), e.get('by')], ensure_ascii=False)

def grid_moved(a, b):
    """O cursor (ou a rolagem) mudou a grade de ecos?"""
    H, W = a.shape[:2]; sl = (slice(int(H * .12), int(H * .88), 3), slice(int(W * .08), int(W * .64), 3))
    d = np.abs(a[sl].astype(np.int16) - b[sl].astype(np.int16)).max(axis=2)
    return int((d > 40).sum()) > 140

def settle(prev=None):
    """Espera o painel de detalhes parar de mudar (ele atualiza com atraso depois que o cursor anda)."""
    time.sleep(.3); a, _m = S.grab(); H, W = a.shape[:2]
    sl = (slice(int(H * .08), int(H * .90), 4), slice(int(W * .66), int(W * .99), 4))
    last = a[sl].astype(np.int16)
    for _i in range(6):
        time.sleep(.12); b, _m = S.grab(); cur = b[sl].astype(np.int16)
        if int((np.abs(cur - last).max(axis=2) > 25).sum()) < 25: return b
        last = cur; a = b
    return a

def step(key, before, tmax=1.0):
    S.key('E', .08, key); t0 = time.time()
    while time.time() - t0 < tmax:
        time.sleep(.08); a, _m = S.grab()
        if grid_moved(before, a): return a
    return None

def total_of(a):
    t = S.ocr_text(S.crop(a, .02, 0, .30, .10), 2)
    m = re.search(r'(\d+)\s*/\s*(\d{3,4})', t)
    return int(m.group(1)) if m else None

def run_echoes():
    print('Escaneando ecos (Wuthering Waves)... (F10 cancela)')
    time.sleep(1.0)
    if not S.OCR: print('OCR do Windows indisponível.'); return
    try: S.sp_pad.get_pad(); time.sleep(2.5)
    except Exception: pass
    a, _m = S.grab(); total = total_of(a)
    print(f'  Ecos na bolsa: {total or "?"}. Comece com o 1º eco (canto superior esquerdo) selecionado.')
    out = []; t0 = time.time(); mn = MIN_LV[0]; below = 0; desc = None; dup = 0; last_key = None
    if mn: print(f'  Só ecos com nível +{mn} ou mais (a bolsa precisa estar ordenada por nível, do maior pro menor).')
    S.key('E', .1, 'pad:RIGHT'); time.sleep(.4); S.key('E', .1, 'pad:LEFT'); time.sleep(.5)   # acorda o controle e volta ao 1º eco
    a, _m = S.grab()
    while True:
        if S.stop_requested(): print('Cancelado.'); break
        a = settle(); e = read_panel(a)
        if not e.get('stats'): time.sleep(.3); a, _m = S.grab(); e = read_panel(a)      # painel ainda atualizando
        lv = e.get('lv'); skip = False
        k = key_of(e)
        if e.get('stats') and k == last_key:
            dup += 1                      # painel igual ao anterior: o cursor não andou de verdade
            if dup >= 4: print('  Travou no mesmo eco: fim (confira se o jogo está em primeiro plano).'); break
            print(f'  mesmo eco de novo, tentando andar ({dup}/3)...')
            nx = step('pad:RIGHT', a, 1.5)
            if nx is None:
                b = step('pad:DOWN', a, 1.2)
                if b is None: print('  Fim da lista.'); break
                for _j in range(5): S.key('E', .08, 'pad:LEFT'); time.sleep(.14)
                time.sleep(.2)
            continue
        dup = 0; last_key = k
        if mn and lv is not None:
            if desc is None:
                desc = lv >= mn
                if not desc: print('  O 1º eco está abaixo do mínimo: vou pular até chegar nos de nível maior (ordem crescente).')
            if lv < mn:
                skip = True; below += 1
                if desc and below >= 3: print(f'  Chegou em ecos abaixo de +{mn}: fim.'); break
            else: below = 0
        if not skip:
            if not e.get('stats'): W.dump(a, 'eco_sem_atributos', [e])
            out.append(e)
            print(f"  {len(out)}: {e.get('n')} +{e.get('lv')} c{e.get('cost')} ({len(e.get('stats') or [])} atrib){' · em ' + e['by'] if e.get('by') else ''}")
        if total and len(out) >= total: break
        nx = step('pad:RIGHT', a)
        if nx is None:        # fim de linha: desce e volta pro começo da linha seguinte
            b = step('pad:DOWN', a, 1.2)
            if b is None: print('  Fim da lista.'); break
            for _j in range(5): S.key('E', .08, 'pad:LEFT'); time.sleep(.14)
            time.sleep(.2)
    print(f'{len(out)} ecos lidos em {int(time.time() - t0)} s.')
    payload = {'app': 'ww-scanner', 'v': 1, 'when': time.strftime('%Y-%m-%d %H:%M'), 'echoes': out}
    open(OUT, 'w', encoding='utf-8').write(json.dumps(payload, ensure_ascii=False))
    try: S.to_clipboard(json.dumps(payload, ensure_ascii=False))
    except Exception: pass
    print('Salvo em', OUT)
