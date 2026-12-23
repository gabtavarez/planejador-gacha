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
    H, W, _ = a.shape
    out = []
    y0, y1 = int(BAR_Y[0] * H), int(BAR_Y[1] * H) + 1
    for fx in SLOT_X:
        x = int(fx * W)
        strip = a[y0:y1, x - 6:x + 7].reshape(-1, 3)
        strip = strip[strip.max(axis=1) > 90]
        out.append(rarity_of(np.median(strip, axis=0)) if len(strip) else 0)
    return out


def _crop(a, fx0, fy0, fx1, fy1):
    H, W, _ = a.shape
    return Image.fromarray(a[int(fy0 * H):int(fy1 * H), int(fx0 * W):int(fx1 * W)].astype('uint8'))


def _clean(t):
    t = re.sub(r"[^A-Za-zÀ-ÿ' ,.-]", ' ', t)
    return re.sub(r'\s+', ' ', t).strip() or None


def read_set(a, ocr):
    """-> (nome PT do set, peças). Bloco 'Efeito de Conjunto': nome à esquerda, 'n/4' à direita."""
    name = _clean(ocr(_crop(a, .617, .59, .76, .615)))
    m = re.search(r'([1-4])\s*/\s*4', ocr(_crop(a, .78, .59, .83, .615)))
    return name, (int(m.group(1)) if m else 0)


def read_epiphany(a, ocr):
    return _clean(re.sub(r'(?i)epifanias?', ' ', ocr(_crop(a, .40, .445, .52, .475))))


def read_equipment(a, ocr):
    """a: ndarray RGB da tela. Retorna dict ou None se não parece a tela de equipamento."""
    st, n = read_set(a, ocr)
    ep = read_epiphany(a, ocr)
    rar = read_rarities(a)
    if not (st or ep) or not any(rar): return None
    return {'set': st, 'n': n, 'rar': rar, 'ep': ep}
