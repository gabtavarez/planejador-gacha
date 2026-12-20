"""Leitura da 'Lista de Personagens' (tela com a grade de retratos e 'Nv. X').
Uma captura dá o nível de todos os personagens. O retrato é reconhecido por comparação
com retratos que o próprio usuário rotulou uma vez (sp_portraits.json)."""
import re, statistics
import numpy as np
from PIL import Image

PS = 24  # lado do retrato reduzido

def find_cards(words):
    """words: [(texto,x,y,w,h)]. Retorna [(cx, ty, nivel)] de cada 'Nv. X' achado."""
    out = []; ws = sorted(words, key=lambda w: (round(w[2] / 8), w[1]))
    for i, (t, x, y, w, h) in enumerate(ws):
        t2 = t.replace(' ', '')
        t2 = re.sub(r'(?<=[Nn][vVy]\.)[Il|i!]$', '1', t2)
        m = re.match(r'^[Nn][vVy]\.?(\d{1,2})$', t2)
        if m: out.append((x + w / 2, y, int(m.group(1)), h)); continue
        if re.match(r'^[Nn][vVy]\.?$', t2):
            for (t3, x3, y3, w3, h3) in ws[i + 1:i + 4]:
                if abs(y3 + h3 - (y + h)) < h * .8 and -h <= x3 - (x + w) < h * 2.5 and re.match(r'^(\d{1,2}|[Il|i!])$', t3):
                    out.append(((x + x3 + w3) / 2, y, int(t3) if t3.isdigit() else 1, h)); break
    out = [o for o in out if 1 <= o[2] <= 90]
    if len(out) < 2: return [], 0, 0
    xs = sorted(o[0] for o in out); ys = []
    for y in sorted(o[1] for o in out):
        if ys and y - ys[-1][-1] < 30: ys[-1].append(y)
        else: ys.append([y])
    ys = [statistics.median(g) for g in ys]
    dx = [b - a for a, b in zip(xs, xs[1:]) if b - a > 40]
    dy = [b - a for a, b in zip(ys, ys[1:]) if b - a > 40]
    def pitch(ds, dflt):
        # vãos podem pular uma fileira/coluna (casa não lida): normaliza pelo menor vão
        if not ds: return dflt
        base = min(ds)
        return statistics.median(d / max(1, round(d / base)) for d in ds)
    colp = pitch(dx, 140)
    rowp = pitch(dy, colp * 1.16)
    # centros de coluna "encaixados" (o texto 'Nv. 1' fica deslocado do centro)
    x0 = min(xs); cols = sorted(set(round((o[0] - x0) / colp) for o in out))
    fixed = []
    for o in out:
        k = round((o[0] - x0) / colp)
        same = [p[0] for p in out if round((p[0] - x0) / colp) == k]
        fixed.append((statistics.median(same), o[1], o[2], o[3]))
    return fixed, colp, rowp

def portrait(img, cx, ty, colp, rowp):
    box = (int(cx - .22 * colp), int(ty - .55 * rowp), int(cx + .36 * colp), int(ty - .05 * rowp))
    return img.crop(box)

def vec(im):
    a = np.asarray(im.convert('RGB').resize((PS, PS), Image.BILINEAR)).astype(float).ravel()
    a -= a.mean(); n = np.linalg.norm(a)
    return a / n if n else a

def match(v, refs):
    """refs: {nome: [vetores]}. Retorna [(score, nome)] ordenado."""
    res = []
    for n, L in refs.items():
        res.append((max(float(np.dot(v, np.asarray(r))) for r in L), n))
    return sorted(res, reverse=True)

def has_card(img, cx, ty, colp, rowp):
    """Tem um card nesta casa da grade? (retrato colorido x fundo escuro liso)"""
    g = np.asarray(portrait(img, cx, ty, colp, rowp).convert('L')).astype(float)
    return g.size > 0 and g.std() > 22 and g.mean() > 25

def read_level(img, cx, ty, h, colp, ocr_fn):
    """Lê o 'Nv. X' de um card só, com zoom. Dígito fino ('1') muitas vezes some no OCR da tela toda."""
    if not ocr_fn: return 1
    box = (int(cx - .42 * colp), int(ty - h * .5), int(cx + .42 * colp), int(ty + h * 1.6))
    crop = img.crop(box)
    txt = ' '.join(w[0] for w in ocr_fn(crop, 4))
    t = re.sub(r'\s+', '', txt)
    m = re.search(r'[Nn][vVy]\.?(\d{1,2})', t) or re.search(r'(\d{1,2})', t)
    if m and 1 <= int(m.group(1)) <= 90: return int(m.group(1))
    if re.search(r'[Nn][vVy]', t): return 1   # leu o "Nv." mas não o dígito: é o "1" fino
    # OCR não leu nada: conta as letras brancas da faixa. "Nv." são 3 peças; "Nv. 1" = 4
    from scipy import ndimage
    band = np.asarray(img.crop((int(cx - .42 * colp), int(ty - h * .2), int(cx + .42 * colp), int(ty + h * 1.3)))).min(2) > 190
    lab, n = ndimage.label(band)
    n = sum(1 for k, sl in enumerate(ndimage.find_objects(lab)) if sl and sl[0].start > 0 and sl[0].stop < band.shape[0]
            and (lab[sl] == k + 1).sum() >= 5)   # ignora pedaços do retrato/borda que encostam no topo/baixo
    return 1 if n == 4 else None

def fill_grid(img, cards, colp, rowp, ocr_fn=None):
    """Completa casas da grade que o OCR da tela inteira não achou."""
    if not cards: return cards
    h = statistics.median(c[3] for c in cards)
    cols = []
    for c in sorted(c[0] for c in cards):
        if not cols or c - cols[-1] > colp * .5: cols.append(c)
    x0 = cols[0]; ncol = round((cols[-1] - x0) / colp) + 1
    cols = [x0 + k * colp for k in range(ncol)]
    rows = sorted(set(round(c[1]) for c in cards)); r0 = rows[0]
    out = list(cards); W, H = img.size
    k = 0
    while True:
        ty = r0 + k * rowp
        if ty + h * 2 > H: break
        any_card = False
        for cx in cols:
            if any(abs(c[0] - cx) < colp * .4 and abs(c[1] - ty) < rowp * .4 for c in out):
                any_card = True; continue
            if has_card(img, cx, ty, colp, rowp):
                out.append((cx, ty, read_level(img, cx, ty, h, colp, ocr_fn), h)); any_card = True
        if not any_card and ty > max(rows): break
        k += 1
    return out

def read_grid(img, words, refs, ocr_fn=None):
    """Retorna (cards, colp, rowp) com cards = [dict(cx,ty,lv,vec,best,score,second)]."""
    cards, colp, rowp = find_cards(words)
    cards = fill_grid(img, cards, colp, rowp, ocr_fn)
    out = []
    for cx, ty, lv, h in cards:
        v = vec(portrait(img, cx, ty, colp, rowp))
        m = match(v, refs) if refs else []
        out.append(dict(cx=cx, ty=ty, lv=lv, vec=v, best=m[0][1] if m else None,
                        score=m[0][0] if m else 0, second=m[1][0] if len(m) > 1 else 0))
    return out, colp, rowp
