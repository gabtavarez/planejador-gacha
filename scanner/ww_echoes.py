"""Scanner de ecos do Wuthering Waves (bolsa de Ecos). Seleciona cada eco com o controle virtual e lê o painel da direita.
Resultado em ww_echoes.json e na área de transferência. v1: ainda sem o set (só nome, custo, nível, atributos). Capturas em ww_debug."""
import json, os, re, time
import numpy as np
from PIL import Image
import sp_scanner as S
import ww_scanner as W

OUT = os.path.join(S.HERE, 'ww_echoes.json')
PANEL = (.66, .08, .99, .80)          # painel de detalhes do eco (direita)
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
        m = re.search(r'COST\s*(\d)', txt, re.I)
        if m: e['cost'] = int(m.group(1)); continue
        if ln and VAL.match(ln[-1][1].replace(' ', '')) and len(ln) >= 2:
            lab = ' '.join(t for _x, t in ln[:-1]).strip(); val = ln[-1][1]
            if len(lab) >= 2 and not re.match(r'^[+\d]', lab) and not re.search(r'habilidade', lab, re.I): e['stats'].append([lab, val])
        elif not e['stats'] and 'lv' not in e and len(txt) > 3: head.append(txt)
    e['n'] = ' '.join(head)[:80]
    return e

def key_of(e): return json.dumps([e.get('n'), e.get('lv'), e.get('cost'), e.get('stats')], ensure_ascii=False)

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
    out = []; last = None; same = 0; t0 = time.time(); mn = MIN_LV[0]; below = 0; desc = None
    if mn: print(f'  Só ecos com nível +{mn} ou mais (a bolsa precisa estar ordenada por nível, do maior pro menor).')
    S.key('E', .1, 'pad:RIGHT'); time.sleep(.3); S.key('E', .1, 'pad:LEFT'); time.sleep(.4)   # acorda o controle sem mudar o eco
    for i in range(4000):
        if S.stop_requested(): print('Cancelado.'); break
        time.sleep(.25); a, _m = S.grab(); e = read_panel(a)
        if not e.get('stats') and not e.get('n'):
            W.dump(a, 'eco_vazio', [e]); same += 1
        k = key_of(e)
        if k == last:
            same += 1
        else:
            same = 0; last = k
            lv = e.get('lv')
            if mn and lv is not None:
                if desc is None: desc = lv >= mn; (not desc) and print('  O 1º eco está abaixo do mínimo: vou pular até chegar nos de nível maior (ordem crescente).')
                if lv < mn:
                    below += 1
                    if desc and below >= 3: print(f'  Chegou em ecos abaixo de +{mn}: fim.'); break
                    S.key('E', .08, 'pad:RIGHT'); continue
                below = 0
            out.append(e)
            if len(out) <= 3 or len(out) % 25 == 0: print(f"  {len(out)}: {e.get('n')} +{e.get('lv')} custo {e.get('cost')} {e['stats'][:3]}")
            if len(out) == 2: W.dump(a, 'eco2', [e])
        if total and len(out) >= total: break
        if same >= 4:
            # fim de linha? tenta descer pro começo da linha seguinte
            S.key('E', .1, 'pad:DOWN'); time.sleep(.3)
            for _j in range(5): S.key('E', .08, 'pad:LEFT'); time.sleep(.12)
            time.sleep(.3)
            a, _m = S.grab(); e2 = read_panel(a)
            if key_of(e2) == last or same >= 8: print('  Fim da lista.'); break
            continue
        S.key('E', .08, 'pad:RIGHT')
    print(f'{len(out)} ecos lidos em {int(time.time() - t0)} s.')
    payload = {'app': 'ww-scanner', 'v': 1, 'when': time.strftime('%Y-%m-%d %H:%M'), 'echoes': out}
    open(OUT, 'w', encoding='utf-8').write(json.dumps(payload, ensure_ascii=False))
    try: S.to_clipboard(json.dumps(payload, ensure_ascii=False))
    except Exception: pass
    print('Salvo em', OUT)
