"""Leitura da tela de equipamento do personagem (Simulação > Implementos/Epifania) do Silver Palace.

Sem dependência do Windows: recebe `ocr(img)->str` (PIL RGB -> texto). Devolve nomes CRUS (em PT);
o site converte pro nome em inglês e pede confirmação antes de gravar.
Raridade = cor da barra na base de cada ícone: branco 1, verde 2, azul 3, roxo 4, dourado 5.
"""
import re
import numpy as np
from PIL import Image

SLOTS = ['Head', 'Neck', 'Secondary Weapon', 'Accessory']
SLOT_X = [.6177, .676, .7354, .7937]       # centro de cada slot (fração da largura)
BAR_Y = (.404, .413)                       # faixa da barra de raridade (fração da altura)


def rarity_of(rgb):
    r, g, b = [int(x) for x in rgb]
    if max(r, g, b) < 90: return 0
    if r > b + 50 and g > b + 25: return 5            # dourado
    if b > g + 60 and r > g + 25: return 4            # roxo
    if g > r + 30 and g > b + 30: return 2            # verde
    if b > r + 40: return 3                           # azul/ciano
    return 1


def read_rarities(a):
    """Acha a barra de raridade (linha clara logo depois de uma linha escura, na base dos slots) e lê a cor de cada uma."""
    H, W, _ = a.shape
    xs = [int(fx * W) for fx in SLOT_X]
    y0, y1 = int(.38 * H), int(.45 * H)
    L = np.array([np.mean([a[y, x - 6:x + 7].mean() for x in xs]) for y in range(y0 - 3, y1 + 3)])
    best, by = 0, None
    for i in range(3, len(L) - 3):
        d = L[i] - L[i - 2]
        if L[i] > 90 and d > best: best, by = d, y0 - 3 + i
    if by is None: by = int(sum(BAR_Y) / 2 * H)
    out = []
    for x in xs:
        strip = a[by:by + 3, x - 6:x + 7].reshape(-1, 3)
        strip = strip[strip.max(axis=1) > 90]
        out.append(rarity_of(np.median(strip, axis=0)) if len(strip) else 0)
    return out


def _crop(a, fx0, fy0, fx1, fy1):
    H, W, _ = a.shape
    return Image.fromarray(a[int(fy0 * H):int(fy1 * H), int(fx0 * W):int(fx1 * W)].astype('uint8'))


def _clean(t):
    t = re.sub(r"[^A-Za-zÀ-ÿ' ,.-]", ' ', t)
    return re.sub(r'\s+', ' ', t).strip() or None


def _ok(t):
    """Texto de nome plausível: sem restos soltos no fim e com pelo menos uma palavra de 3+ letras."""
    if not t: return None
    toks = t.split()
    while toks and len(toks[-1]) <= 2: toks.pop()
    t = ' '.join(toks)
    return t if any(len(w) >= 3 for w in toks) else None


def read_set(a, ocr):
    """-> (nome PT do set, peças). Bloco 'Efeito de Conjunto': nome à esquerda, 'n/4' à direita."""
    name = _clean(ocr(_crop(a, .617, .59, .76, .615)))
    m = re.search(r'([1-4])\s*/\s*4', ocr(_crop(a, .78, .59, .83, .615)))
    n = int(m.group(1)) if m else 0
    return (_ok(name) if n else None), n


def read_epiphany(a, ocr):
    return _ok(_clean(re.sub(r'(?i)epifanias?', ' ', ocr(_crop(a, .40, .445, .56, .475)))))


def read_equipment(a, ocr):
    """a: ndarray RGB da tela. Sem set e/ou sem epifania equipada ('Sem efeito de conjunto', 'Não equipado') vira None nesses campos."""
    st, n = read_set(a, ocr)
    ep = read_epiphany(a, ocr)
    rar = read_rarities(a)
    return {'set': st, 'n': n, 'rar': rar, 'ep': ep}
