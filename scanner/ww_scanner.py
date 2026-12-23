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
def _k(s): return _n(s).replace('l', 'i').replace('1', 'i')   # o OCR confunde I maiúsculo com l minúsculo (Iuno -> luno)
NN = {_k(n): n for n in NAMES}

def words_of(a):
    return S.ocr(Image.fromarray(a.astype('uint8')), 1)

PT_ALIAS = [('guardia', 'costa', 'Shorekeeper')]   # nomes que o jogo em português mostra diferente do inglês

def find_name(words):
    allt = _n(' '.join(w[0] for w in words))
    for a1, a2, nm in PT_ALIAS:
        if a1 in allt and a2 in allt: return nm
    toks = [w[0] for w in sorted(words, key=lambda w: (w[2], w[1]))]
    cands = []
    for i, t in enumerate(toks):
        cands.append(t)
        if i + 1 < len(toks): cands.append(t + toks[i + 1])
    best = (0, None)
    for c in cands:
        k = _k(c)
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

SK_KEYS = ['bas', 'ski', 'for', 'lib', 'int']          # ATQ Normal, Hab. de Ressonância, Circuito, Liberação, Intro
SK_X = [.243, .36, .503, .64, .758]                       # posição horizontal de cada coluna na tela de Habilidade
TAB_ORDER = ['visao', 'arma', 'eco', 'hab']

def _show(e):
    s = e.get('s') or {}
    return (f"  {e['n']}: nível {e.get('lv', '?')}/{e.get('cap', '?')}" + (f", arma {e['wp']}" if 'wp' in e else ', arma ?')
            + (', skills ' + '/'.join(str(s.get(k, '?')) for k in SK_KEYS) if s else ', skills ?'))

def tab_of(a):
    """Aba do menu do Ressonador, lida pelo título no canto de cima à esquerda."""
    t = S.ocr_text(S.crop(a, .02, 0, .30, .10), 2).lower()
    if 'habil' in t: return 'hab'
    if 'arma' in t: return 'arma'
    if 'geral' in t or 'vis' in t: return 'visao'
    if re.search(r'\beco', t): return 'eco'
    return None

def nav(target):
    """Vai pra aba 'target' com o controle virtual (cima/baixo) e confirma pelo título. Retorna a captura ou None."""
    for _try in range(7):
        if S.stop_requested(): return None
        a, _m = S.grab(); t = tab_of(a)
        if t == target: return a
        if t in TAB_ORDER:
            d = TAB_ORDER.index(target) - TAB_ORDER.index(t)
            for _i in range(abs(d)):
                S.key('E', .08, 'pad:DOWN' if d > 0 else 'pad:UP'); time.sleep(.2)
            time.sleep(.3)
        else:           # título não lido (animação) ou o 1º toque só acordou o controle
            time.sleep(.35)
            a, _m = S.grab()
            if tab_of(a) is None: S.key('E', .08, 'pad:DOWN' if target != 'visao' else 'pad:UP'); time.sleep(.4)
    return None

def wcrop(a, x0, y0, x1, y1, sc=2):
    c = S.crop(a, x0, y0, x1, y1)
    if not isinstance(c, Image.Image): c = Image.fromarray(np.asarray(c).astype('uint8'))
    return S.ocr(c, sc)

def read_skills(a):
    H, W = a.shape[:2]; cols = [[] for _ in SK_KEYS]
    for t, x, y, w, h in wcrop(a, 0, .55, 1, 1, 2):
        cx = (x + w / 2) / W; i = min(range(5), key=lambda k: abs(SK_X[k] - cx))
        if abs(SK_X[i] - cx) < .07: cols[i].append((round(y / 30), x, t))
    out = {}
    for i, c in enumerate(cols):
        txt = ' '.join(t for _y, _x, t in sorted(c))
        m = re.search(r'(\d{1,2})\s*/\s*1[0O]\b', txt)
        if m and 1 <= int(m.group(1)) <= 10: out[SK_KEYS[i]] = int(m.group(1))
    return out

def scan_tab(t):
    """Lê a aba atual (já aberta), por recortes ampliados. Retorna dict parcial."""
    n_try = 5 if t == 'hab' else 6
    for _try in range(n_try):
        time.sleep(.3 if _try == 0 else .35); a, _m = S.grab()
        if t == 'visao':
            w = wcrop(a, .08, .14, .34, .31, 2); name = find_name(w); lv, txt = find_levels(w)
            if name and lv: return {'n': name, 'lv': lv[0][0], 'cap': lv[0][1]}
            if _try == n_try - 1:
                dump(a, 'visao', [txt])
                print('     nome lido na tela: ' + (txt[:40] or '(nada)'))
                if name: return {'n': name}
        elif t == 'arma':
            lv, _x = find_levels(wcrop(a, .08, .20, .34, .31, 2))
            if lv: return {'wp': lv[0][0]}
        else:
            sk = read_skills(a)
            if len(sk) >= 5 or (len(sk) >= 3 and _try == n_try - 1): return {'s': sk}
    if t == 'hab': dump(a, 'skills', [])
    return {}

def next_char(before):
    """Aperta RB e espera o personagem mudar (a tela muda bastante)."""
    dif = lambda x, y: float(np.abs(x[::8, ::8].astype(float) - y[::8, ::8].astype(float)).mean())
    for _try in range(3):
        S.key('E', .1, 'pad:RB'); t0 = time.time(); time.sleep(.3)
        while time.time() - t0 < 2.2:
            a, _m = S.grab()
            if dif(a, before) > 5: time.sleep(.35); return True
            time.sleep(.12)
    return False

def run_chars():
    print('Escaneando personagens (Wuthering Waves)... (F10 cancela)')
    time.sleep(1.0)
    if not S.OCR: print('OCR do Windows indisponível.'); return
    try: S.sp_pad.get_pad(); time.sleep(2.5)    # o jogo troca pra interface de controle depois que o controle virtual aparece
    except Exception: pass
    a = nav('visao')
    if a is None: print('  Abra o menu do Ressonador (tecla C) na aba Visão Geral e tente de novo.'); return
    chars = {}; forward = True; same = 0; unk = 0; last = None; t_all = time.time()
    while len(chars) < 90:
        if S.stop_requested(): print('Cancelado.'); break
        rec = {}
        for t in (['visao', 'arma', 'hab'] if forward else ['hab', 'arma', 'visao']):
            a = nav(t)
            if a is None: print('  Não consegui abrir a aba', t); continue
            rec.update(scan_tab(t))
            if t == 'visao' and forward:
                n = rec.get('n')
                if n and n in chars: break          # voltou ao começo da lista: não precisa ler o resto
        n = rec.get('n')
        if not n:
            dump(a, 'sem_nome', [rec]); unk += 1
            if unk >= 2: print('  Não reconheci dois personagens seguidos; parando aqui.'); break
            print('  Não reconheci este personagem; pulando.'); forward = not forward
            a, _m = S.grab()
            if not next_char(a): break
            continue
        unk = 0
        if n in chars and n != last: print('  Voltou a um personagem já lido: fim da lista.'); break
        if n == last:
            same += 1
            if same >= 2: print('  O jogo não trocou de personagem; fim.'); break
        else: same = 0
        if n != last or not chars.get(n):
            e = {k: v for k, v in rec.items() if k != 'n'}; chars[n] = e; print(_show({'n': n, **e}))
        last = n; forward = not forward
        a, _m = S.grab()
        if not next_char(a): print('  A tela não mudou mais; fim.'); break
    print(f'{len(chars)} personagens lidos em {int(time.time() - t_all)} s.')
    if chars: emit(chars)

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
