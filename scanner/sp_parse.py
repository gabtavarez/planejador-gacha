"""Leitura de texto do jogo em português (sem dependências do Windows, testável em qualquer lugar)."""
import re, math, unicodedata

def norm(s):
    s = unicodedata.normalize('NFKD', str(s or ''))
    s = ''.join(ch for ch in s if not unicodedata.combining(ch))
    return re.sub(r'\s+', ' ', s.lower()).strip()

# nome que aparece na tela (sem acento, minúsculo) -> nome no app
ALIAS = {
    'cinderela': 'Cinderella', 'cinderella': 'Cinderella', 'ashley': 'Cinderella',
    'detetive': 'The Detective', 'detective': 'The Detective', 'alice': 'The Detective',
    'munin': 'The Detective', 'hugin': 'The Detective',
    'capita kaboom': 'Captain Kaboom', 'capitao kaboom': 'Captain Kaboom',
    'captain kaboom': 'Captain Kaboom', 'kaboom': 'Captain Kaboom',
    'cynthia ii': 'Cynthia II', 'cynthia 2': 'Cynthia II', 'cynthia': 'Cynthia II',
    'rosa vermelha': 'Red Rose', 'red rose': 'Red Rose',
}

FALLBACK = {'inspet': 'Lorin', 'cavaleira': 'Gratia'}

def match_name(text, chars=(), extra=None):
    t = norm(text)
    if not t: return None
    for k in sorted(extra or {}, key=len, reverse=True):   # apelidos aprendidos nesta conta (nome real -> personagem)
        if k and k in t: return extra[k]
    for k in sorted(ALIAS, key=len, reverse=True):
        if k in t: return ALIAS[k]
    for c in sorted(chars, key=len, reverse=True):
        if norm(c) in t: return c
    # OCR errado numa letra ("Lorln"): casa por semelhança com cada palavra
    import difflib
    names = {norm(c): c for c in chars}
    for k, v in ALIAS.items(): names.setdefault(k, v)
    for tok in re.findall(r'[a-z0-9]{4,}', t):
        m = difflib.get_close_matches(tok, list(names), n=1, cutoff=.8)
        if m: return names[m[0]]
    # último recurso: o rótulo da identidade que aparece ao lado do nome
    for k, v in FALLBACK.items():
        if k in t: return v
    return None

CAPS = (20, 30, 40, 50, 60, 70, 80)

def parse_level(text):
    """'50 /50', 'NIVEL 40/40', '5 0/50' -> (nível, teto) ou None."""
    t = str(text or '').replace('O', '0').replace('o', '0')
    for m in re.finditer(r'(\d[\d ]{0,3})\s*/\s*(\d{2})', t):
        lv = int(m.group(1).replace(' ', '')); cap = int(m.group(2))
        if cap in CAPS and 1 <= lv <= cap: return lv, cap
    return None

_FIX = str.maketrans({'O': '0', 'o': '0', 'l': '1', 'I': '1', '|': '1', 'S': '5'})

def _frac(s):
    s = s.translate(_FIX).replace(' ', '')
    m = re.fullmatch(r'(\d{1,2})/(\d{1,2})', s)
    return (int(m.group(1)), int(m.group(2))) if m else None

def parse_methods(words, W):
    """words: [(texto, x, y, w, h)] de uma ou mais leituras (OCR em vários ângulos, coordenadas da imagem recortada).
    Layout da tela de Métodos: coluna esquerda = Básico (em cima) e Skill (embaixo); meio = Ultimate;
    direita = Tactical Assault. Fração x/1 é a passiva. Retorna {'bas','ski','ult','tac','pas'} ou None."""
    ws = list(words); cands = []
    for t, x, y, w, h in ws:
        f = _frac(t)
        if f: cands.append((f, x + w / 2, y + h / 2))
    for a in ws:  # "5" + "/10" separados
        for b in ws:
            if a is b: continue
            ta = a[0].translate(_FIX).strip(); tb = b[0].translate(_FIX).strip()
            if re.fullmatch(r'\d{1,2}', ta) and re.fullmatch(r'/\d{1,2}', tb):
                if abs((a[2] + a[4] / 2) - (b[2] + b[4] / 2)) < 60 and 0 <= b[1] - a[1] < 90:
                    cands.append(((int(ta), int(tb[1:])), (a[1] + b[1] + b[3]) / 2, (a[2] + b[2]) / 2))
    ok = [c for c in cands if c[0][1] in (1, 10) and 0 <= c[0][0] <= c[0][1]]
    groups = []  # junta leituras repetidas do mesmo rótulo (vários ângulos de OCR)
    for f, x, y in ok:
        for g in groups:
            if abs(sum(g['xs']) / len(g['xs']) - x) < 60 and abs(sum(g['ys']) / len(g['ys']) - y) < 60 and g['mx'] == f[1]:
                g['v'].append(f[0]); g['xs'].append(x); g['ys'].append(y); break
        else:
            groups.append({'mx': f[1], 'v': [f[0]], 'xs': [x], 'ys': [y]})
    for g in groups:
        g['val'] = max(set(g['v']), key=g['v'].count); g['x'] = sum(g['xs']) / len(g['xs']); g['y'] = sum(g['ys']) / len(g['ys'])
    sk = [g for g in groups if g['mx'] == 10]
    if len(sk) < 4: return None
    if len(sk) > 4: sk = sorted(sk, key=lambda g: -len(g['v']))[:4]
    cx = W * .45
    left = sorted([g for g in sk if g['x'] < cx * .8], key=lambda g: g['y'])
    right = sorted([g for g in sk if g['x'] > cx * 1.15], key=lambda g: g['y'])
    mid = [g for g in sk if g not in left and g not in right]
    out = {}
    if len(left) >= 2: out['bas'], out['ski'] = left[0]['val'], left[-1]['val']
    if mid: out['ult'] = max(mid, key=lambda g: g['y'])['val']
    if right: out['tac'] = right[-1]['val']
    if len(out) < 4: return None
    ps = [g for g in groups if g['mx'] == 1]
    if ps: out['pas'] = ps[-1]['val']
    return out

def parse_account(text):
    """Texto de OCR da tela (Reputação, Nível de Crise, Vitalidade) -> dict com o que achou."""
    t = re.sub(r'\s+', ' ', str(text or ''))
    d = {}
    m = re.search(r'N[ií]vel de Crise\W{0,3}(\d)\b', t, re.I) or re.search(r'Crise\W{0,3}(?:Nv\.?\s*)?(\d)\b', t, re.I)
    if m: d['cl'] = int(m.group(1))
    m = re.search(r'Reputa\S*\W{0,3}(?:Nv\.?\s*)?(\d{1,2})\b', t, re.I)
    if m: d['rep'] = int(m.group(1))
    m = re.search(r'(\d[\d.,]{0,6})\s*/\s*(\d[\d.,]{3,6})', t)
    if m:
        a, b = int(re.sub(r'\D', '', m.group(1))), int(re.sub(r'\D', '', m.group(2)))
        if 1000 <= b <= 20000 and a <= b: d['xp'] = a
    m = re.search(r'(\d{1,3})\s*/\s*240\b', t)
    if m and int(m.group(1)) <= 240: d['vit'] = int(m.group(1))
    return d

def unrotate(x, y, angle, orig, rot):
    """Ponto (x,y) na imagem girada com PIL rotate(angle, expand=True) -> coordenada na imagem original."""
    th = math.radians(angle)
    dx, dy = x - rot[0] / 2, y - rot[1] / 2
    return orig[0] / 2 + dx * math.cos(th) - dy * math.sin(th), orig[1] / 2 + dx * math.sin(th) + dy * math.cos(th)
