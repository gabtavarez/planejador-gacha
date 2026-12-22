"""Leitura das telas de personagem (Identidade, Motivo, Métodos) do Silver Palace.

Sem dependência do Windows: recebe uma função `ocr(img)->str` (PIL RGB -> texto), então dá pra testar em qualquer lugar.
Em vez de recortes fixos, acha os números pela COR (nível = dígitos grandes dourados; Métodos = pílulas brancas
inclinadas) e entrega ao OCR uma imagem limpa (preto sobre branco, tamanho certo).
"""
import re, math
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage


def _rgb(a):
    return a[..., 0], a[..., 1], a[..., 2]


def gold_mask(a, lenient=False):
    """Dourado/amarelo claro dos números do jogo."""
    r, g, b = _rgb(a)
    if lenient:
        return (r > 165) & (g > 135) & (r - b > 40) & (g - b > 22)
    return (r > 185) & (g > 160) & (r - b > 55) & (g - b > 35)


def _render(mask, pad=28, target_h=44):
    """máscara booleana -> imagem preta sobre branco, com margem, altura do glifo ~target_h."""
    ys, xs = np.where(mask)
    if not len(ys): return None
    m = mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    sc = target_h / max(1, m.shape[0])
    im = Image.fromarray(np.where(m, 0, 255).astype('uint8'))
    im = im.resize((max(4, int(im.width * sc)), max(4, int(im.height * sc))), Image.LANCZOS)
    im = im.point(lambda v: 0 if v < 140 else 255)
    return ImageOps.expand(im, pad, 255).convert('RGB')


def _lumbin(img, pct=92):
    g = np.asarray(img.convert('L')).astype(float)
    t = max(np.percentile(g, pct) * .8, 120)
    return Image.fromarray(np.where(g >= t, 0, 255).astype('uint8')).convert('RGB')


def _first_num(text, lo=1, hi=80, expect=None):
    toks = re.findall(r'\d+', str(text or ''))
    for i, t in enumerate(toks):
        if len(t) == 1 and expect == 2 and i + 1 < len(toks) and len(toks[i + 1]) == 1:
            t = t + toks[i + 1]                      # "4 0" -> 40
        if lo <= int(t) <= hi: return int(t)
    return None


def _digits(text):
    return [int(x) for x in re.findall(r'\d{1,3}', str(text or ''))]


def _vote(vals):
    vals = [v for v in vals if v is not None]
    if not vals: return None
    return max(set(vals), key=vals.count)


# ---------------------------------------------------------------- nível (aba Identidade)
def level_box(a):
    """Caixa (x0,y0,x1,y1) dos dígitos grandes do nível, ou None."""
    H, W, _ = a.shape
    X0, X1, Y0, Y1 = int(.02 * W), int(.48 * W), int(.10 * H), int(.50 * H)
    sub = a[Y0:Y1, X0:X1]
    m = gold_mask(sub, True)
    lab, n = ndimage.label(m)
    raw = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        h = s[0].stop - s[0].start; w = s[1].stop - s[1].start
        if h >= .016 * H and w <= 2.2 * h and (lab[s] == i + 1).sum() > .05 * h * w:   # pedaços de glifo (sem barras/linhas)
            raw.append([s[1].start, s[0].start, s[1].stop, s[0].stop])
    # junta pedaços sobrepostos na horizontal (um "3" ou "2" quebrado em duas partes)
    merged = True
    while merged:
        merged = False
        for i in range(len(raw)):
            for j in range(i + 1, len(raw)):
                p, q = raw[i], raw[j]
                if min(p[2], q[2]) - max(p[0], q[0]) > 0 and abs((p[1] + p[3]) / 2 - (q[1] + q[3]) / 2) < .1 * H and max(p[3], q[3]) - min(p[1], q[1]) <= .098 * H:
                    raw[i] = [min(p[0], q[0]), min(p[1], q[1]), max(p[2], q[2]), max(p[3], q[3])]; del raw[j]; merged = True; break
            if merged: break
    # só o que tem cara de dígito do nível: altura ~7,5% da tela e posição perto do canto esquerdo (~15% x, ~27% y)
    def ok(c):
        h = c[3] - c[1]; w = c[2] - c[0]
        cx = (c[0] + c[2]) / 2 + X0; cy = (c[1] + c[3]) / 2 + Y0
        return .058 * H <= h <= .098 * H and w <= .9 * h and .07 * W <= cx <= .27 * W and .16 * H <= cy <= .39 * H
    comps = [tuple(c) for c in raw if ok(c)]
    if not comps: return None
    ex, ey = .15 * W - X0, .27 * H - Y0
    big = min(comps, key=lambda c: abs((c[0] + c[2]) / 2 - ex) + abs((c[1] + c[3]) / 2 - ey))
    h0 = big[3] - big[1]
    # dígitos do mesmo número: altura parecida, base alinhada, vizinhos horizontais
    band = [c for c in comps if .5 * h0 <= (c[3] - c[1]) <= 1.15 * h0 and abs(c[3] - big[3]) <= .2 * h0]
    band.sort(key=lambda c: c[0])
    grp = [big]
    for c in band:
        if c is big: continue
        if min(abs(c[0] - g[2]) for g in grp) <= .8 * h0 or min(abs(c[2] - g[0]) for g in grp) <= .8 * h0:
            grp.append(c)
    box = (min(c[0] for c in grp) + X0, min(c[1] for c in grp) + Y0, max(c[2] for c in grp) + X0, max(c[3] for c in grp) + Y0)
    return box


def read_level(a, ocr, dbg=None):
    """Retorna (nível, teto|None) ou None."""
    box = level_box(a)
    if not box:
        if dbg is not None: dbg.append('sem dígitos dourados grandes na tela')
        return None
    x0, y0, x1, y1 = box; h = y1 - y0; w = x1 - x0
    pad = int(.12 * h)
    reg = a[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad]
    m = gold_mask(reg, True)
    m = ndimage.binary_closing(m, iterations=1)
    m = ndimage.binary_dilation(m, iterations=1)
    expect = 2 if w > .8 * h else 1
    votes = []

    for th in (36, 48, 60, 30):
        im = _render(m, 30, th)
        if im is None: continue
        t = str(ocr(im, 1)).replace(' ', ''); nums = [n for n in _digits(t) if 1 <= n <= 80]
        if dbg is not None: dbg.append(f'altura {th}: "{str(t).strip()[:20]}"')
        if nums:
            n = nums[0]
            if len(str(n)) == expect: votes.extend([n, n])
            else: votes.append(n)
    # B) recorte com contexto (NÍVEL, /40) binarizado por luminância, em várias escalas: é o que o OCR do Windows já lia
    ctx = a[max(0, y0 - int(.25 * h)):y1 + int(.25 * h), max(0, x0 - int(.9 * h)):x1 + int(1.1 * h)]
    for pct in ((92, 88) if not votes else ()):
        b = _lumbin(Image.fromarray(ctx.astype('uint8')), pct)
        b = ImageOps.expand(b, 20, 'white')
        for sc in (0.5, 0.4, 0.6, 0.7, 1.0):
            t = ocr(b, sc)
            n = _first_num(t, 1, 80, expect)
            if dbg is not None: dbg.append(f'contexto {pct}%/{sc}: "{str(t).strip()[:20]}"')
            if n: votes.append(n)
        if votes: break
    lv = _vote(votes)
    if not lv and w < .45 * h: lv = 1      # glifo bem estreito e nenhum OCR leu: é o nível 1
    if not lv: return None
    # teto: "/40" pequeno e cinza, logo à direita embaixo dos dígitos
    cap = None
    H = a.shape[0]
    cx0, cx1 = x1 + 1, x1 + int(.75 * h); cy0, cy1 = y0 + int(.55 * h), y1 + int(.08 * h)
    sub = a[cy0:cy1, cx0:cx1]
    if sub.size:
        g = sub.mean(axis=2)
        for q in (70, 55, 80):
            t = max(np.percentile(g, q), 95)
            mm = g >= t
            if mm.sum() < 20: continue
            im = _render(mm, 24, 40)
            if im is None: continue
            nums = [n for n in _digits(ocr(im, 1)) if 20 <= n <= 80 and n >= lv]
            if nums: cap = nums[0]; break
    return lv, cap


# ---------------------------------------------------------------- Motive (aba Motivo)
def read_motive(a, ocr, dbg=None):
    """'Nv. 40/Nv. 40' no painel da direita. Retorna (nível, teto|None) ou None."""
    H, W, _ = a.shape
    best = None
    for (fx0, fy0, fx1, fy1) in ((.74, .20, .92, .29), (.70, .215, 1.0, .305), (.68, .20, 1.0, .32)):
        reg = a[int(fy0 * H):int(fy1 * H), int(fx0 * W):int(fx1 * W)]
        cands = []; bare = []
        raw = Image.fromarray(reg.astype('uint8'))
        for sc in (1, 2, 0.7):
            cands.append(('cor', sc, raw))
        cands.append(('lum', 1, ImageOps.expand(_lumbin(raw, 90), 20, 'white')))
        m = gold_mask(reg, True)
        lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=3))
        keep = np.zeros_like(m)
        for i, s2 in enumerate(ndimage.find_objects(lab)):
            if (s2[0].stop - s2[0].start) >= .012 * H: keep |= (lab == i + 1) & m
        for th in (40, 52):
            im = _render(keep, 30, th)
            if im is not None: cands.append(('mascara', 1, im))
        for kind, sc, im in cands:
            t = str(ocr(im, sc)); tt = t.replace(' ', '')
            if dbg is not None: dbg.append(f'motive {kind}/{sc}: "{t.strip()[:24]}"')
            mm = re.search(r'(\d{1,2})/(?:Nv\.?)?(\d{1,2})', tt, re.I)
            if mm and 1 <= int(mm.group(1)) <= 80: return int(mm.group(1)), int(mm.group(2))
            n = _first_num(t, 1, 80)
            if n: bare.append(n)
        if bare:
            return (_vote(bare), None)
    return None


# ---------------------------------------------------------------- Métodos (pílulas "5/10")
def find_pills(a):
    """Acha as pílulas brancas inclinadas com 'x/10' / 'x/1'. Retorna [(cx, cy, ângulo, máscara_bool_recortada, bbox)]."""
    H, W, _ = a.shape
    r, g, b = _rgb(a)
    white = (np.minimum(np.minimum(r, g), b) > 222)
    white = ndimage.binary_closing(white, iterations=1)
    filled = ndimage.binary_fill_holes(white)
    lab, n = ndimage.label(filled)
    out = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        comp = (lab[s] == i + 1)
        area = comp.sum()
        if not (.0012 * H * H <= area <= .012 * H * H): continue
        ys, xs = np.nonzero(comp)
        pts = np.stack([xs, ys], 1).astype(float); c = pts.mean(0)
        ev, evec = np.linalg.eigh(np.cov((pts - c).T))
        if ev[1] < 1e-6 or ev[1] / max(ev[0], 1e-6) < 4.0: continue  # só formas alongadas (pílula ~3:1; disco ~1:1)
        ang = math.degrees(math.atan2(evec[1, 1], evec[0, 1]))
        if ang > 90: ang -= 180
        if ang < -90: ang += 180
        out.append((c[0] + s[1].start, c[1] + s[0].start, ang, comp, (s[1].start, s[0].start, s[1].stop, s[0].stop)))
    return out


def _pill_text(a, p, ocr, dbg=None):
    """Lê o número PRETO e em negrito da pílula (o '/10' é lavanda e fica de fora). Retorna int 0..10 ou None."""
    cx, cy, ang, comp, (x0, y0, x1, y1) = p
    pad = 6
    X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), x1 + pad, y1 + pad
    crop = a[Y0:Y1, X0:X1].astype('uint8').copy()
    mm = np.zeros(crop.shape[:2], bool)
    mm[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = comp
    mm = ndimage.binary_dilation(mm, iterations=2)
    crop[~mm] = 255                                   # fora da pílula vira branco
    im = Image.fromarray(crop); votes = []
    for rot in (ang, ang - 2, ang + 2):               # A) pílula inteira endireitada: texto real "2/10"
        full = im.rotate(rot, expand=True, resample=Image.BICUBIC, fillcolor=(255, 255, 255))
        for sc in (3, 2):
            t = str(ocr(ImageOps.expand(full, 16, 'white'), sc)).replace(' ', '')
            if dbg is not None: dbg.append(f'pílula inteira {int(cx)},{int(cy)} x{sc}: "{t[:12]}"')
            mm = re.match(r'^\D{0,2}(\d{1,2})[/|\\Il1]', t)
            if mm and 0 <= int(mm.group(1)) <= 10: votes.append(int(mm.group(1)))
    if votes: return _vote(votes)
    for rot in (ang, ang - 2, ang + 2):               # endireita o texto
        im2 = im.rotate(rot, expand=True, resample=Image.BICUBIC, fillcolor=(255, 255, 255))
        g = np.asarray(im2.convert('L')).astype(float)
        dark = g < 110
        # tira a borda fina da pílula: só o que fica longe das bordas
        h, w = dark.shape
        inner = np.zeros_like(dark); inner[int(.12 * h):int(.9 * h), int(.1 * w):int(.9 * w)] = True
        dark &= inner
        if dark.sum() < 12: continue
        lab, n = ndimage.label(ndimage.binary_dilation(dark, iterations=1))
        objs = ndimage.find_objects(lab)
        hs = [s2[0].stop - s2[0].start for s2 in objs]
        keep = np.zeros_like(dark)
        for i, s2 in enumerate(objs):
            if hs[i] >= .6 * max(hs): keep |= dark & (lab == i + 1)
        ys, xs = np.where(keep)
        if len(ys) and (xs.max() - xs.min() + 1) < .42 * (ys.max() - ys.min() + 1):   # glifo bem estreito = "1"
            votes.extend([1, 1]); continue
        for th in (40, 52):
            ri = _render(keep, 30, th)
            if ri is None: continue
            t = str(ocr(ri, 1)).replace(' ', '').strip()
            if dbg is not None: dbg.append(f'pílula {int(cx)},{int(cy)} ang {rot:.0f} alt {th}: "{t[:10]}"')
            nums = [n for n in _digits(t) if 0 <= n <= 10]
            if nums: votes.append(nums[0])
    return _vote(votes)


def read_methods(a, ocr, dbg=None):
    """Retorna {'bas','ski','ult','tac','pas'} ou None. Ordem na tela, da esquerda pra direita:
    Básico, Skill, Ultimate, Tactical e a Passiva (x/1) na ponta direita."""
    pills = sorted(find_pills(a), key=lambda p: p[0])
    if dbg is not None: dbg.append(f'{len(pills)} pílulas brancas')
    if len(pills) > 5:
        pills = [p for p in pills if p[1] > .5 * a.shape[0]]
    if len(pills) != 5: return None
    vals = [_pill_text(a, p, ocr, dbg) for p in pills]
    if dbg is not None: dbg.append(f'valores lidos: {vals}')
    if sum(v is not None for v in vals[:4]) < 4: return None
    out = {k: v for k, v in zip(('bas', 'ski', 'ult', 'tac'), vals[:4])}
    if vals[4] is not None: out['pas'] = min(1, vals[4])
    return out


# ---------------------------------------------------------------- Métodos (tela "Ver Métodos": lista à esquerda com "Lv.N")
ROWS_M = (.19, .316, .439, .562, .685)       # centro vertical de cada método (Básico, Skill, Ultimate, Tactical, Passiva)

def _lv_text(im, ocr, dbg, tag, digit=False, ths=(60, 85, 110)):
    """OCR de um recorte com 'Lv.N' claro sobre fundo escuro. Retorna int ou None."""
    g = im.convert('L')
    votes = []
    for inv in (True,):
        for th in ths:
            b = g.point(lambda v, th=th: 255 if v > th else 0)
            if inv: b = ImageOps.invert(b)
            t = str(ocr(ImageOps.expand(b.resize((b.width * 3, b.height * 3)), 20, 'white'), 1)).replace(' ', '')
            if dbg is not None: dbg.append(f'{tag} inv={inv} th={th}: "{t[:12]}"')
            t = re.sub(r'(?i)(l\s*v\s*[.,:_-]?)\s*[Il|!]\s*$', r'\g<1>1', t); t = re.sub(r'(?i)(l\s*v\s*[.,:_-]?)\s*[Oo]\s*$', r'\g<1>0', t)   # serifa: o '1' sai como I/l e o '0' como O
            if digit and re.fullmatch(r'[Il|!]', t.strip('.,:_- ')): t = '1'
            m = re.search(r'^\D{0,3}(\d{1,2})\D{0,2}$', t) if digit else (re.search(r'[LlI1][A-Za-z]{0,2}[.,:_-]?(\d{1,2})', t) or re.search(r'^\D{0,3}(\d{1,2})\D{0,2}$', t))
            if m and 0 <= int(m.group(1)) <= 10: votes.append(int(m.group(1)))
    return votes


def _method_tops(a):
    """Acha o topo da linha 'Lv.N' de cada um dos 5 métodos (lista à esquerda). Detecta por brilho; se não achar 5, usa posições fixas."""
    H, W, _ = a.shape
    FIX = (.1835, .3012, .4189, .5375, .655)
    try:
        g = a[int(.10 * H):int(.80 * H), int(.087 * W):int(.112 * W)].astype('int32').mean(2) > 110
        p = g.sum(1) > 0
        bands = []; on = False
        for k, v in enumerate(p):
            if v and not on: st = k; on = True
            if (not v) and on: bands.append([st, k]); on = False
        if on: bands.append([st, len(p)])
        mg = []
        for b in bands:                                   # junta pedaços colados (gap < ~0,6% da altura)
            if mg and b[0] - mg[-1][1] < .006 * H: mg[-1][1] = b[1]
            else: mg.append(b)
        groups = []
        for b in mg:                                      # um grupo por método: nome, traço e Lv.N
            if groups and b[0] - groups[-1][-1][1] < .037 * H: groups[-1].append(b)
            else: groups.append([b])
        groups = [gp for gp in groups if len(gp) >= 2]
        if len(groups) == 5:
            tops = [gp[-1][0] / H + .10 for gp in groups]
            if all(abs(tp - f) < .03 for tp, f in zip(tops, FIX)): return tops
    except Exception:
        pass
    return list(FIX)

def read_methods_list(a, ocr, dbg=None):
    """Lê os 5 níveis da tela de Métodos (Lv.N de cada item da lista à esquerda; o 1º também no canto superior direito).
    Retorna {'bas','ski','ult','tac','pas'} ou None. Níveis 1..10 (passiva 1)."""
    H, W, _ = a.shape
    vals = []
    for i, top in enumerate(_method_tops(a)):
        y0, y1 = int((top - .006) * H), int((top + .032) * H)
        row = Image.fromarray(a[y0:y1, int(.062 * W):int(.115 * W)].astype('uint8'))
        dg = Image.fromarray(a[y0:y1, int(.088 * W):int(.115 * W)].astype('uint8'))
        vs = _lv_text(row, ocr, dbg, f'método {i + 1}') + _lv_text(dg, ocr, dbg, f'método {i + 1} dígito', True)
        v = _vote(vs) if vs else None
        if v is None and i < 4:       # leitura falhou: tenta mais limiares e pequenas variações de altura
            for dy in (0, -.006, .006):
                ya, yb = int((top - .006 + dy) * H), int((top + .032 + dy) * H)
                r2 = Image.fromarray(a[ya:yb, int(.062 * W):int(.115 * W)].astype('uint8'))
                d2 = Image.fromarray(a[ya:yb, int(.088 * W):int(.115 * W)].astype('uint8'))
                ex = (45, 70, 100, 130, 150)
                vs = _lv_text(r2, ocr, dbg, f'método {i + 1} (retry)', False, ex) + _lv_text(d2, ocr, dbg, f'método {i + 1} dígito (retry)', True, ex)
                if vs: v = _vote(vs); break
        if i == 0:   # o selecionado (1º) tem fundo claro: confere pelo "Lv.N" grande do canto superior direito
            tr = Image.fromarray(a[int(.095 * H):int(.17 * H), int(.94 * W):int(.995 * W)].astype('uint8'))
            tg = Image.fromarray(a[int(.095 * H):int(.17 * H), int(.965 * W):int(.995 * W)].astype('uint8'))
            vs2 = _lv_text(tr, ocr, dbg, 'método 1 (canto)') + _lv_text(tg, ocr, dbg, 'método 1 (canto) dígito', True)
            if vs2: v = _vote(vs2)
        vals.append(v)
    if dbg is not None: dbg.append(f'métodos (lista): {vals}')
    if sum(v is not None for v in vals[:4]) < 4: return None
    out = {k: v for k, v in zip(('bas', 'ski', 'ult', 'tac'), vals[:4])}
    if vals[4] is not None: out['pas'] = min(1, vals[4])
    return out
