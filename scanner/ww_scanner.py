"""Scanner do Wuthering Waves (personagens: nome, nível e arma), separado do scanner do Silver Palace.

Usa a leitura de tela (OCR) e o controle virtual de sp_scanner.py. Não foi calibrado no jogo ainda: salva capturas
em ww_debug pra ajustar. Resultado em ww_scan.json e na área de transferência (Ctrl+V no Planejador, Wuthering Waves).
"""
import difflib, json, os, re, time, unicodedata
import numpy as np
from PIL import Image
import sp_scanner as S

NAMES = ["Aalto", "Aemeath", "Anna", "Augusta", "Baizhi", "Brant", "Buling", "Calcharo", "Camellya", "Cantarella", "Carlotta", "Cartethyia", "Changli", "Chisa", "Chixia", "Ciaccona", "Danjin", "Denia", "Encore", "Galbrena", "Hiyuki", "Hsin", "Iuno", "Jianxin", "Jingran", "Jinhsi", "Jiyan", "Lily", "Lingyang", "Lucielle", "Lucilla", "Lucy", "Lumi", "Lupa", "Luuk Herssen", "Lynae", "Mornye", "Mortefi", "Phoebe", "Phrolova", "Qingxiao", "Qiuyuan", "Rebecca", "Roccia", "Rover", "Sanhua", "Shorekeeper", "Sigrika", "Suisui", "Suoming", "Taoqi", "Verina", "Xiangli Yao", "Yangyang", "Yangyang: Xuanling", "Yinlin", "Youhu", "Yuanwu", "Zani", "Zhezhi"]
OUT_FILE = os.path.join(S.HERE, 'ww_scan.json')
DEBUG_DIR = os.path.join(S.HERE, 'ww_debug'); _dumps = [0]
CAPS = {20, 30, 40, 50, 60, 70, 80, 90}
S.SC.setdefault('D', 0x20); S.VK.setdefault('D', 0x44)

def _n(s): return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode())
NN = {_n(n): n for n in NAMES}

def words_of(a):
    return S.ocr(Image.fromarray(a.astype('uint8')), 1)

def find_name(words):
    toks = [w[0] for w in sorted(words, key=lambda w: (w[2], w[1]))]
    cands = []
    for i, t in enumerate(toks):
        cands.append(t)
        if i + 1 < len(toks): cands.append(t + toks[i + 1])
    best = (0, None)
    for c in cands:
        k = _n(c)
        if len(k) < 4: continue
        for nk, n in NN.items():
            if abs(len(k) - len(nk)) > 3: continue
            r = difflib.SequenceMatcher(None, k, nk).ratio()
            if r > best[0]: best = (r, n)
    return best[1] if best[0] >= .82 else None

def find_levels(words):
    ws = sorted(words, key=lambda w: (round(w[2] / 24), w[1]))
    txt = ' '.join(w[0] for w in ws)
    return [(int(a), int(b)) for a, b in re.findall(r'(\d{1,2})\s*/\s*(\d{2})\b', txt) if int(b) in CAPS and 1 <= int(a) <= int(b)], txt

def read_screen(a):
    """Retorna {'n','lv','cap','wp'} do personagem na tela (ou None se não reconheceu)."""
    w = words_of(a); name = find_name(w); lv, txt = find_levels(w)
    if not name: return None, txt
    e = {'n': name}
    if lv: e['lv'], e['cap'] = lv[0]
    if len(lv) > 1: e['wp'] = lv[1][0]
    return e, txt

def dump(a, tag, lines):
    if _dumps[0] >= 12: return
    _dumps[0] += 1
    try:
        os.makedirs(DEBUG_DIR, exist_ok=True)
        t = f'{int(time.time())}_{re.sub(r"[^A-Za-z0-9]", "", tag or "x")}'
        Image.fromarray(a.astype('uint8')).save(os.path.join(DEBUG_DIR, t + '.png'))
        open(os.path.join(DEBUG_DIR, t + '.txt'), 'w', encoding='utf-8').write('\n'.join(map(str, lines)))
        print(f'     (tela salva em ww_debug\\{t}.png)')
    except Exception as ex: print('     não consegui salvar debug:', ex)

def emit(chars):
    payload = {'app': 'ww-scanner', 'v': 1, 'when': time.strftime('%Y-%m-%d %H:%M'), 'chars': chars}
    old = {}
    if os.path.exists(OUT_FILE):
        try: old = json.load(open(OUT_FILE, encoding='utf-8'))
        except Exception: old = {}
    oc = old.get('chars') if isinstance(old.get('chars'), dict) else {}
    for n, e in chars.items(): oc.setdefault(n, {}).update(e)
    old.update({k: v for k, v in payload.items() if k != 'chars'}); old['chars'] = oc
    open(OUT_FILE, 'w', encoding='utf-8').write(json.dumps(old, ensure_ascii=False))
    S.to_clipboard(json.dumps(payload, ensure_ascii=False))
    print('\nPronto! JSON copiado. Cole (Ctrl+V) no Planejador (Wuthering Waves, qualquer aba).')
    print('Também salvo em', OUT_FILE)

def weapon_level():
    """Vai pra aba Arma (baixo; o 1º toque pode só acordar o controle), lê 'Nv.xx /yy' da arma e volta (cima)."""
    res = None; on_arma = False
    for _t in range(2):
        S.key('E', .12, 'pad:DOWN'); a = _settled(); w = words_of(a)
        if 'arma' in ' '.join(x[0] for x in w).lower():
            on_arma = True; lv, _x = find_levels(w); res = lv[0][0] if lv else None; break
    if on_arma: S.key('E', .12, 'pad:UP'); _settled()
    return res

def _show(e):
    return f"  {e['n']}: nível {e.get('lv', '?')}/{e.get('cap', '?')}" + (f", arma {e['wp']}" if 'wp' in e else '')

def _settled():
    return S.settle(2.5)

METHODS = [('pad:RB', 'RB')]   # só RB/LB: direita/baixo mudam de aba do menu e não de personagem

def _press(m):
    if m.startswith('pad:'): S.key('E', .12, m)
    else: S.key('E', .12, m)

def run_chars():
    print('Escaneando personagens (Wuthering Waves)... (F10 cancela)')
    time.sleep(1.0)
    if not S.OCR: print('OCR do Windows indisponível.'); return
    try: S.sp_pad.get_pad(); time.sleep(2.5)    # o jogo troca pra interface de controle depois que o controle virtual aparece
    except Exception: pass
    a = _settled(); e, txt = read_screen(a)
    if not e:
        dump(a, 'sem_nome', [txt]); print('  Não reconheci o personagem. Abra o menu do Ressonador (tecla C) com o personagem à mostra e tente de novo.'); return
    print('  Tela atual:')
    if e.get('lv') is None: dump(a, e['n'], [txt]); print('  Não achei "Nv. xx/yy" na tela. Salvei uma captura em ww_debug pra eu ajustar.')
    wl = weapon_level()
    if wl: e['wp'] = wl
    print(_show(e))
    chars = {e['n']: {k: v for k, v in e.items() if k != 'n'}}
    first = e['n']; method = None
    for m, label in METHODS:      # descobre qual botão troca de personagem (o 1º toque pode só "acordar" a interface de controle)
        for _t in range(3):
            if S.stop_requested(): print('Cancelado.'); return
            _press(m); t0 = time.time(); got = None
            while time.time() - t0 < 2.0:
                time.sleep(0.3); b, _x = S.grab(); got, _t2 = read_screen(b)
                if got and got['n'] != first: break
                got = None
            if got: break
        if got: method = m; print(f'  Troca de personagem funciona com: {label}.'); cur = got; break
    if method is None:
        print('  O jogo não trocou de personagem pelos botões testados. Modo manual: troque de personagem você mesmo (devagar, ~1 s em cada).')
        print('  Eu finalizo sozinho depois de 20 s sem personagem novo. F10 cancela sem salvar.')
        return live(chars, first)
    while True:
        if S.stop_requested(): print('Cancelado.'); return
        a = _settled(); e, txt = read_screen(a)
        if not e: dump(a, 'perdeu', [txt]); print('  Perdi o nome na tela; parando aqui.'); break
        if e['n'] in chars and e['n'] != first or (e['n'] == first and len(chars) > 1):
            print('  Voltou a um personagem já lido: fim da lista.'); break
        wl = weapon_level()
        if wl: e['wp'] = wl
        chars[e['n']] = {k: v for k, v in e.items() if k != 'n'}; print(_show(e))
        if len(chars) > 90: break
        prev = e['n']; ok = False
        for _try in range(3):
            _press(method); t0 = time.time()
            while time.time() - t0 < 3.0:
                time.sleep(0.3); b, _x = S.grab(); g, _t = read_screen(b)
                if g and g['n'] != prev: ok = True; break
            if ok: break
        if not ok: print('  A tela não mudou mais; fim.'); break
    print(f'{len(chars)} personagens lidos.')
    emit(chars)

def live(chars, first):
    """Modo manual: lê sozinho a cada personagem que aparece; termina após 20 s sem novidade."""
    last = None; t_new = time.time(); prev = None
    dif = lambda x, y: float(np.abs(x[::8, ::8].astype(float) - y[::8, ::8].astype(float)).mean())
    while time.time() - t_new < 20:
        if S.stop_requested(): print('Cancelado.'); return
        a, _m = S.grab(); st = last is not None and dif(a, last) < 0.6; last = a
        if st and (prev is None or dif(a, prev) > 0.2):
            prev = a; e, txt = read_screen(a)
            if e and e['n'] not in chars:
                chars[e['n']] = {k: v for k, v in e.items() if k != 'n'}; print(_show(e)); t_new = time.time()
        time.sleep(0.3)
    print(f'{len(chars)} personagens lidos.')
    emit(chars)
