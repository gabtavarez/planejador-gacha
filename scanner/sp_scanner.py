"""SP Scanner - lê inventário e personagens do Silver Palace e gera JSON pro Planejador gacha.

Uso: rode iniciar.bat, abra o jogo em tela cheia (ou janela sem borda) no monitor principal.
  F6  = nível de todos (abra a Lista de Personagens: grade com retratos e 'Nv. X')
  F7  = ler conta (Reputação, Nível de Crise, Vitalidade, Ounce) na tela aberta
  F8  = escanear inventário (abra o Inventário em qualquer aba antes)
  F9  = escanear personagens (abra a tela do 1º personagem, aba Identidade)
  F10 = sair
No fim de cada escaneamento o JSON vai pra área de transferência: cole (Ctrl+V) no Planejador.
"""
import base64, ctypes, io, json, os, re, sys, time, asyncio
import numpy as np
from PIL import Image, ImageFilter
import mss
from sp_parse import match_name, parse_methods, parse_account, unrotate
import sp_chars, sp_grid, sp_pad, sp_gear
from scipy import ndimage

HERE = os.path.dirname(sys.executable) if getattr(sys, 'frozen', False) else os.path.dirname(os.path.abspath(__file__))
RES = getattr(sys, '_MEIPASS', HERE)
DATA = json.load(open(os.path.join(RES, 'sp_scanner_data.json'), encoding='utf-8'))
DIG = {k: np.array(v, dtype=float).reshape(16, 10) for k, v in DATA['digits'].items()}
ICONS = {k: Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA') for k, v in DATA['icons'].items()}
RAR = DATA['rar']; NAME = DATA['name']; CHARS = DATA['chars']
OUT_FILE = os.path.join(HERE, 'sp_scan.json')


# ---------------- versão e auto-atualização (releases do GitHub) ----------------
try:
    from _build import BUILD
except Exception:
    BUILD = 0
REPO = 'gabtavarez/planejador-gacha'

def auto_update():
    """Ao abrir (só no .exe): confere a release 'scanner-latest'; se for mais nova, baixa, troca o .exe e reabre."""
    if not getattr(sys, 'frozen', False) or '--sem-update' in sys.argv: return
    import urllib.request, subprocess
    exe = sys.executable; old = exe[:-4] + '.old.exe'; new = exe[:-4] + '.new.exe'
    for f in (old, new):
        try: os.remove(f)
        except OSError: pass
    base = f'https://github.com/{REPO}/releases/download/scanner-latest/'
    try:
        v = int(urllib.request.urlopen(base + 'versao.txt', timeout=8).read().decode().strip())
    except Exception:
        print('  (não consegui conferir atualização; seguindo com a versão atual)'); return
    if v <= BUILD: print(f'  Versão {BUILD}: atualizada.'); return
    print(f'  Nova versão {v} (a sua é {BUILD}). Baixando...')
    try:
        urllib.request.urlretrieve(base + 'Gacha-Scanner.exe', new)
        with open(new, 'rb') as fh: head = fh.read(2)
        if os.path.getsize(new) < 5_000_000 or head != b'MZ': raise RuntimeError('arquivo baixado inválido')
        os.rename(exe, old); os.rename(new, exe)
    except Exception as e:
        print('  Falha ao atualizar:', e, '- seguindo com a versão atual.')
        try:
            if not os.path.exists(exe) and os.path.exists(old): os.rename(old, exe)
            if os.path.exists(new): os.remove(new)
        except OSError: pass
        return
    print('  Atualizado! Reabrindo...')
    subprocess.Popen([exe], creationflags=0x00000008)  # DETACHED_PROCESS
    os._exit(0)

# ---------------- Windows: input, hotkeys, clipboard ----------------
user32 = ctypes.windll.user32
try:
    ctypes.windll.shcore.SetProcessDpiAwareness(2)
except Exception:
    user32.SetProcessDPIAware()

PUL = ctypes.POINTER(ctypes.c_ulong)
class KI(ctypes.Structure):
    _fields_ = [("wVk", ctypes.c_ushort), ("wScan", ctypes.c_ushort), ("dwFlags", ctypes.c_ulong), ("time", ctypes.c_ulong), ("dwExtraInfo", PUL)]
class MI(ctypes.Structure):
    _fields_ = [("dx", ctypes.c_long), ("dy", ctypes.c_long), ("mouseData", ctypes.c_ulong), ("dwFlags", ctypes.c_ulong), ("time", ctypes.c_ulong), ("dwExtraInfo", PUL)]
class _U(ctypes.Union):
    _fields_ = [("ki", KI), ("mi", MI)]
class INPUT(ctypes.Structure):
    _fields_ = [("type", ctypes.c_ulong), ("u", _U)]

SC = {'Q': 0x10, 'E': 0x12, 'ESC': 0x01}
VK = {'Q': 0x51, 'E': 0x45, 'ESC': 0x1B}
KEY_METHOD = 'sc'
FG_HWND = None
PAD_MAP = {'E': 'RB', 'Q': 'LB', 'ESC': 'B'}
def key(name, hold=0.12, method=None):
    method = method or KEY_METHOD
    if method == 'pad' or method.startswith('pad:'):
        pad = sp_pad.get_pad()
        if pad: pad.press(method[4:] if method.startswith('pad:') else PAD_MAP.get(name, name), hold)
        return
    sc, vk = SC[name], VK[name]
    if method == 'post' and FG_HWND:
        lp = 1 | (sc << 16)
        user32.PostMessageW(FG_HWND, 0x0100, vk, lp); time.sleep(hold); user32.PostMessageW(FG_HWND, 0x0101, vk, lp | 0xC0000000); time.sleep(0.05); return
    if method == 'kbe':
        user32.keybd_event(vk, sc, 0, 0); time.sleep(hold); user32.keybd_event(vk, sc, 2, 0); time.sleep(0.05); return
    for up in (0, 1):
        if method == 'sc': i = INPUT(type=1, u=_U(ki=KI(0, sc, 0x0008 | (0x0002 if up else 0), 0, None)))
        else: i = INPUT(type=1, u=_U(ki=KI(vk, sc, 0x0002 if up else 0, 0, None)))
        user32.SendInput(1, ctypes.byref(i), ctypes.sizeof(i))
        time.sleep(hold if not up else 0.05)

def mouse_move(x, y):
    user32.SetCursorPos(int(x), int(y)); time.sleep(0.05)

def click(x, y):
    mouse_move(x, y); time.sleep(0.08)
    for f in (0x0002, 0x0004):
        i = INPUT(type=0, u=_U(mi=MI(0, 0, 0, f, 0, None)))
        user32.SendInput(1, ctypes.byref(i), ctypes.sizeof(i)); time.sleep(0.08)

def wheel(x, y, clicks):
    mouse_move(x, y)
    for _ in range(abs(clicks)):
        i = INPUT(type=0, u=_U(mi=MI(0, 0, ctypes.c_ulong(-120 if clicks < 0 else 120).value, 0x0800, 0, None)))
        user32.SendInput(1, ctypes.byref(i), ctypes.sizeof(i)); time.sleep(0.03)

def pressed(vk):
    return user32.GetAsyncKeyState(vk) & 0x8000

CANCEL = [False]   # a janela (sp_gui) liga isto pelo botão Cancelar
def stop_requested():
    return bool(pressed(0x79)) or CANCEL[0]  # F10

def to_clipboard(text):
    import subprocess
    p = subprocess.Popen(['clip'], stdin=subprocess.PIPE, shell=True, creationflags=0x08000000)
    p.communicate(text.encode('utf-16-le'))

# ---------------- captura ----------------
SCT = mss.mss()
def grab():
    m = SCT.monitors[1]
    s = SCT.grab(m)
    return np.asarray(Image.frombytes('RGB', s.size, s.rgb)).astype(int), m

# ---------------- inventário: células, dígitos, ícones ----------------
def find_numbers(a):
    H, W, _ = a.shape
    lum = a.mean(2); mn = a.min(2)
    wht = mn > 140; wht[:, int(W * .70):] = 0; wht[:int(H * .08)] = 0
    lab, _ = ndimage.label(wht)
    blobs = []
    for sl in ndimage.find_objects(lab):
        if sl is None: continue
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        h, w = y1 - y0, x1 - x0
        if not (W * .007 < h < W * .016 and w < h): continue
        Y0, X0 = max(0, y0 - 4), max(0, x0 - 4)
        reg = lum[Y0:y1 + 4, X0:x1 + 4]; msk = ~wht[Y0:y1 + 4, X0:x1 + 4]
        if msk.any() and reg[msk].mean() > 75: continue
        blobs.append([x0, y0, x1, y1])
    blobs.sort(key=lambda b: (round(b[3] / 6), b[0]))
    nums = []
    for b in blobs:
        if nums and abs(nums[-1]['y1'] - b[3]) <= 3 and b[0] - nums[-1]['x1'] < (b[3] - b[1]) * .6:
            g = nums[-1]; g['x1'] = b[2]; g['y0'] = min(g['y0'], b[1])
        else:
            nums.append({'x0': b[0], 'x1': b[2], 'y0': b[1], 'y1': b[3]})
    return nums, lum, mn

def find_cells(a):
    H, W, _ = a.shape
    nums, lum, mn = find_numbers(a)
    cand = []
    for n in nums:
        cx = (n['x0'] + n['x1']) / 2
        sl = (slice(n['y0'], n['y1'] + 1), slice(max(0, int(cx - W * .025)), int(cx + W * .025)))
        m = mn[sl] < 100
        if m.any() and 22 <= lum[sl][m].mean() <= 78:
            cand.append(dict(n, cx=cx))
    rows = {}
    for c in cand:
        k = next((k for k in rows if abs(k - c['y1']) <= 2), c['y1'])
        rows.setdefault(k, []).append(c)
    diffs = []
    for r in rows.values():
        xs = sorted(c['cx'] for c in r)
        diffs += [b - a_ for a_, b in zip(xs, xs[1:]) if W * .05 < b - a_ < W * .12]
    if not diffs: return [], 0
    p = float(np.median(diffs))
    anchor = max(rows, key=lambda k: len(rows[k]))
    if len(rows[anchor]) < 2: return [], p
    x0 = min(c['cx'] for c in rows[anchor]); rp = p * 1.153
    al = lambda v, q: abs(v / q - round(v / q)) < .08
    good = {k: r for k, r in rows.items() if all(al(c['cx'] - x0, p) for c in r) and al(k - anchor, rp)}
    return [c for k in sorted(good) for c in sorted(good[k], key=lambda c: c['cx'])], p

def read_qty(a, c, p):
    mn = a.min(2)
    x0, x1 = int(c['cx'] - p * .32), int(c['cx'] + p * .32)
    reg = mn[c['y0'] - 1:c['y1'] + 2, x0:x1].astype(float)
    cols = (reg > 110).any(0); s = ''; i = 0
    while i < len(cols):
        if not cols[i]: i += 1; continue
        j = i
        while j < len(cols) and cols[j]: j += 1
        g = reg[:, i:j]; rr = np.where((g > 110).any(1))[0]; g = g[rr.min():rr.max() + 1]
        v = np.asarray(Image.fromarray(np.clip(g, 0, 255).astype('uint8')).resize((10, 16), Image.BILINEAR)).astype(float)
        v = (v - v.min()) / (v.max() - v.min() + 1e-6)
        s += min(DIG, key=lambda d: ((DIG[d] - v) ** 2).sum()); i = j
    return int(s) if s else 0

def rarity(a, c, p):
    import colorsys
    cx = int(c['cx']); y = int(c['y1'] - p * .22)
    reg = a[y - 3:y + 3, int(cx - p * .42):int(cx - p * .30)].reshape(-1, 3).mean(0)
    h, s, v = colorsys.rgb_to_hsv(*(reg / 255)); h *= 360
    if s < .15: return 1
    return 5 if (h < 60 or h >= 330) else 2 if h < 180 else 3 if h < 240 else 4

N = 40
_icon_cache = {}
def icon_arr(k, sz):
    if (k, sz) not in _icon_cache:
        _icon_cache[(k, sz)] = np.asarray(ICONS[k].resize((sz, sz), Image.BILINEAR)).astype(float)
    return _icon_cache[(k, sz)]

def match(crop, cands):
    cr = crop.resize((N, N), Image.BILINEAR).convert('RGB')
    bg = np.asarray(cr.filter(ImageFilter.GaussianBlur(8))).astype(float)
    C = np.asarray(cr).astype(float); Cc = C - C.mean((0, 1))
    res = []
    for k in cands:
        best = -9
        for s in (0.8, 0.9, 1.0, 1.1):
            sz = int(round(N * s)); ic = icon_arr(k, sz)
            for dx in (-2, 0, 2):
                for dy in (-2, 0, 2):
                    ox = (N - sz) // 2 + dx; oy = (N - sz) // 2 + dy
                    comp = bg.copy()
                    x0, y0, x1, y1 = max(0, ox), max(0, oy), min(N, ox + sz), min(N, oy + sz)
                    A = ic[y0 - oy:y1 - oy, x0 - ox:x1 - ox]; al = A[:, :, 3:] / 255
                    comp[y0:y1, x0:x1] = A[:, :, :3] * al + comp[y0:y1, x0:x1] * (1 - al)
                    a_ = comp - comp.mean((0, 1))
                    sc = (a_ * Cc).sum() / np.sqrt((a_ * a_).sum() * (Cc * Cc).sum() + 1e-6)
                    best = max(best, sc)
        res.append((best, k))
    res.sort(reverse=True)
    return res

def scan_inventory_image(a):
    cells, p = find_cells(a)
    im = Image.fromarray(a.astype('uint8')); found = {}
    for c in cells:
        r = rarity(a, c, p); cands = [k for k in ICONS if RAR.get(k) == r]
        if not cands: continue
        box = (int(c['cx'] - p * .44), int(c['y1'] - p * 1.04), int(c['cx'] + p * .44), int(c['y1'] - p * .15))
        m = match(im.crop(box), cands)
        s1, k1 = m[0]; s2 = m[1][0] if len(m) > 1 else 0
        if (s1 >= .84 and s1 - s2 >= .025) or (s1 >= .76 and s1 - s2 >= .12):
            found[k1] = max(found.get(k1, 0), read_qty(a, c, p))
    return found, len(cells)

# ---------------- OCR do Windows (personagens e Ounce) ----------------
def _ocr_mods():
    try:
        from winrt.windows.media.ocr import OcrEngine
        from winrt.windows.graphics.imaging import SoftwareBitmap, BitmapPixelFormat, BitmapAlphaMode
        from winrt.windows.storage.streams import DataWriter
        return OcrEngine, SoftwareBitmap, BitmapPixelFormat, BitmapAlphaMode, DataWriter
    except Exception:
        try:
            from winsdk.windows.media.ocr import OcrEngine
            from winsdk.windows.graphics.imaging import SoftwareBitmap, BitmapPixelFormat, BitmapAlphaMode
            from winsdk.windows.storage.streams import DataWriter
            return OcrEngine, SoftwareBitmap, BitmapPixelFormat, BitmapAlphaMode, DataWriter
        except Exception:
            return None
OCR = _ocr_mods()
_engine = None
def ocr(img, scale=2):
    """img: PIL RGB. Retorna lista de (texto, x, y, w, h) por palavra."""
    global _engine
    if not OCR: return []
    OcrEngine, SoftwareBitmap, BitmapPixelFormat, BitmapAlphaMode, DataWriter = OCR
    if _engine is None:
        _engine = None
        try:  # o jogo está em português: força OCR pt-BR (precisa do pacote de idioma do Windows)
            from winrt.windows.globalization import Language
            _engine = OcrEngine.try_create_from_language(Language('pt-BR'))
        except Exception:
            try:
                from winsdk.windows.globalization import Language
                _engine = OcrEngine.try_create_from_language(Language('pt-BR'))
            except Exception:
                _engine = None
        if _engine is None:
            _engine = OcrEngine.try_create_from_user_profile_languages()
            print('Aviso: OCR em português indisponível; usando o idioma do Windows. Instale o idioma pt-BR em Configurações > Hora e idioma.')
    if scale != 1: img = img.resize((max(8, int(img.width * scale)), max(8, int(img.height * scale))), Image.LANCZOS)
    bgra = np.asarray(img.convert('RGBA'))[:, :, [2, 1, 0, 3]].tobytes()
    dw = DataWriter()
    try: dw.write_bytes(bgra)
    except TypeError: dw.write_bytes(list(bgra))
    bmp = SoftwareBitmap.create_copy_from_buffer(dw.detach_buffer(), BitmapPixelFormat.BGRA8, img.width, img.height, BitmapAlphaMode.PREMULTIPLIED)
    async def run(): return await _engine.recognize_async(bmp)
    res = asyncio.run(run()); out = []
    for line in res.lines:
        for w in line.words:
            r = w.bounding_rect
            out.append((w.text, r.x / scale, r.y / scale, r.width / scale, r.height / scale))
    return out

def ocr_text(img, scale=2):
    return ' '.join(w[0] for w in ocr(img, scale))

def crop(a, fx0, fy0, fx1, fy1):
    H, W, _ = a.shape
    return Image.fromarray(a[int(fy0 * H):int(fy1 * H), int(fx0 * W):int(fx1 * W)].astype('uint8'))

def read_ounce(a):
    t = ocr_text(crop(a, .70, 0, .82, .09))
    n = re.findall(r'\d[\d.,]{2,}', t)
    return int(re.sub(r'\D', '', n[0])) if n else None

def char_name(a):
    t = ocr_text(crop(a, .03, 0, .25, .09))
    return match_name(t, CHARS), t

def read_fraction(img):
    t = ocr_text(img, 3).replace(' ', '')
    m = re.search(r'(\d{1,2})/(?:Nv\.?)?(\d{1,2})', t, re.I)
    return (int(m.group(1)), int(m.group(2))) if m else None


def _invert(img):
    from PIL import ImageOps
    return ImageOps.invert(img.convert('L')).convert('RGB')

def _binar(img, thr=None, pct=92):
    """Texto claro -> preto sobre branco (o OCR lê muito melhor que sobre o fundo azul do jogo)."""
    g = np.asarray(img.convert('L')).astype(float)
    t = thr if thr else max(np.percentile(g, pct) * .8, 120)
    return Image.fromarray(np.where(g >= t, 0, 255).astype('uint8')).convert('RGB')

def read_level(a, dbg=None):
    """Nível grande (fonte fina dourada) na aba Identidade; o teto '/NN' é pequeno e cinza, então é opcional.
    Retorna (nível, teto|None) ou None."""
    whole = crop(a, .085, .21, .22, .335); num = crop(a, .122, .225, .182, .325)
    tries = []; lv = None
    for im in (whole, num):
        for sc in (0.5, 0.4, 0.6, 0.7):
            for pct in (92, 88):
                t = ocr_text(_binar(im, pct=pct), sc); tries.append(t)
                nums = [int(x) for x in re.findall(r'\d{1,3}', t.replace('/', ' '))]
                nums = [n for n in nums if 1 <= n <= 80]
                if nums: lv = nums[0]; break
            if lv: break
        if lv: break
    if not lv:
        if dbg is not None: dbg.extend(tries)
        return None
    cap = None
    for box in ((.178, .283, .2, .317), (.176, .28, .205, .32)):
        c = crop(a, *box)
        for thr in (110, 100, 125, 90):
            b = _binar(c, thr=thr); b = b.resize((b.width * 4, b.height * 4), Image.BICUBIC)
            b = Image.fromarray(np.pad(np.asarray(b), ((20, 20), (20, 20), (0, 0)), constant_values=255))
            m = re.search(r'(\d{2})', ocr_text(b, 1).replace(' ', ''))
            if m and 20 <= int(m.group(1)) <= 80 and int(m.group(1)) >= lv: cap = int(m.group(1)); break
        if cap: break
    return lv, cap

def read_wp(a, dbg=None):
    """Nível do Motive na aba Motive: 'Nv. 40/Nv. 40'."""
    img = crop(a, .74, .20, .92, .29); tries = []
    for sc in (1, 2, 0.7):
        t = ocr_text(img, sc).replace(' ', ''); tries.append(t)
        m = re.search(r'(\d{1,2})/(?:Nv\.?)?(\d{1,2})', t, re.I)
        if m: return int(m.group(1)), int(m.group(2))
    if dbg is not None: dbg.extend(tries)
    return None

def read_skills(a):
    img = crop(a, .05, .35, .95, 1)
    words = []
    for ang in (0, -5, 5, -10, 10):  # os números dos Métodos ficam inclinados na tela
        im = img if ang == 0 else img.rotate(ang, expand=True, resample=Image.BICUBIC)
        for t, x, y, w, h in ocr(im, 2):
            if ang:
                cx, cy = unrotate(x + w / 2, y + h / 2, ang, img.size, im.size); x, y = cx - w / 2, cy - h / 2
            words.append((t, x, y, w, h))
    return parse_methods(words, img.size[0])

SIDE = {'ident': .187, 'motive': .308, 'methods': .547}
def side_click(m, which):
    click(m['left'] + m['width'] * .038, m['top'] + m['height'] * SIDE[which]); time.sleep(1.2)

# ---------------- rotinas ----------------
def run_account():
    if not OCR:
        print('OCR do Windows não disponível.'); return
    a, m = grab()
    words = ocr(Image.fromarray(a.astype('uint8')), 1)
    acc = parse_account(' '.join(w[0] for w in words))
    oz = read_ounce(a)
    if oz: acc['oz'] = oz
    if not acc:
        print('Não achei Reputação, Nível de Crise ou Vitalidade nesta tela. Abra a tela de perfil/Reputação ou o Combat Training e tente de novo.'); return
    print('  Conta:', acc)
    emit({'acc': acc})


def emit(payload):
    payload = {'app': 'sp-scanner', 'v': 1, 'when': time.strftime('%Y-%m-%d %H:%M'), **payload}
    old = {}
    if os.path.exists(OUT_FILE):
        try: old = json.load(open(OUT_FILE, encoding='utf-8'))
        except Exception: old = {}
    for k, v in payload.items():
        if k == 'chars' and isinstance(v, dict) and isinstance(old.get(k), dict):
            for n, e in v.items():
                cur = old[k].setdefault(n, {})
                for kk, vv in e.items():
                    if vv in (None, {}, []): continue
                    if isinstance(vv, dict) and isinstance(cur.get(kk), dict): cur[kk].update(vv)
                    else: cur[kk] = vv
        elif k == 'inv': old[k] = v                       # novo escaneamento do inventário SUBSTITUI o antigo
        elif isinstance(v, dict) and isinstance(old.get(k), dict): old[k].update(v)
        else: old[k] = v
    open(OUT_FILE, 'w', encoding='utf-8').write(json.dumps(old, ensure_ascii=False))
    txt = json.dumps(payload, ensure_ascii=False)       # o que vai pro Ctrl+V é só o que foi lido AGORA
    to_clipboard(txt)
    print('\nPronto! JSON copiado. Cole (Ctrl+V) no Planejador (Silver Palace > Meu plano).')
    print('Também salvo em', OUT_FILE)

TAB_X = [.306, .354, .402, .449, .497, .545, .593, .637]  # ícones das abas do inventário (fração da largura)
TAB_Y = .052

def header(a):
    H, W, _ = a.shape
    return a[:int(H * .09), :int(W * .25)].astype(float)

def changed(a, b):
    return np.abs(header(a) - header(b)).mean() > 6

def tabview(a):
    H, W, _ = a.shape
    return a[:int(H * .6):4, :int(W * .7):4].astype(float)

def tab_changed(a, b):
    """Troca de aba do inventário: o título é pequeno demais, então compara a grade de itens."""
    return np.abs(tabview(a) - tabview(b)).mean() > 3

def find_input_method(m):
    """Descobre como o jogo aceita a troca de aba. Retorna 'sc' | 'vk' | 'kbe' | 'click' | None."""
    global KEY_METHOD
    if sp_pad.get_pad():
        for nxt, prv in (('RB', 'LB'), ('RT', 'LT'), ('RIGHT', 'LEFT')):
            for _try in range(3):      # o 1º toque pode só "acordar" a interface de controle
                a0, _ = grab(); key('E', method='pad:' + nxt); time.sleep(1.0); a1, _ = grab()
                if tab_changed(a0, a1):
                    key('Q', method='pad:' + prv); time.sleep(0.8)
                    PAD_MAP['E'] = nxt; PAD_MAP['Q'] = prv
                    KEY_METHOD = 'pad'; print(f'  controle virtual funciona ({nxt}/{prv} trocam de aba)'); return 'pad'
        print('  controle virtual: nenhuma troca de aba detectada (RB, RT, direita).')
    for meth in ('sc', 'vk', 'kbe'):
        a0, _ = grab(); key('E', method=meth); time.sleep(1.0); a1, _ = grab()
        if tab_changed(a0, a1):
            key('Q', method=meth); time.sleep(0.8)
            KEY_METHOD = meth; print(f'  tecla E funciona (modo {meth})'); return meth
    a0, _ = grab()
    click(m['left'] + m['width'] * TAB_X[3], m['top'] + m['height'] * TAB_Y); time.sleep(1.0)
    a1, _ = grab()
    if tab_changed(a0, a1): print('  troca de aba por clique funciona'); return 'click'
    return None

OZ = [None]
def scan_tab(inv, label):
    last = None
    for page in range(8):
        a, m = grab()
        if OCR and OZ[0] is None: OZ[0] = read_ounce(a)    # a 1ª aba (Motivos) não mostra moedas: tenta em todas
        found, ncell = scan_inventory_image(a)
        for k, v in found.items(): inv[k] = max(inv.get(k, 0), v)
        print(f'  {label}, tela {page + 1}: {ncell} itens, {len(found)} materiais')
        sig = (ncell, tuple(sorted(found.items())))
        if ncell == 0 or sig == last or ncell < 40: break  # menos de ~5 fileiras cheias: não precisa rolar
        last = sig
        if KEY_METHOD == 'pad':
            for _ in range(5): key('DOWN', .08, 'pad:DOWN')
            time.sleep(0.6)
        else:
            wheel(m['left'] + m['width'] * .35, m['top'] + m['height'] * .55, -6); time.sleep(0.7)

def live_capture(inv, max_seconds=420):
    """Modo manual: lê a tela a cada ~0,6 s enquanto o usuário rola/troca de aba com o mouse. F8 de novo = terminar, F10 = cancelar."""
    print('  >>> Agora role o inventário com o MOUSE e passe por TODAS as abas (Q/E ou clique).')
    print('  >>> Devagar: pare ~1 s em cada tela. Eu leio sozinho. Quando acabar, aperte F8 de novo. (F10 cancela)')
    while pressed(0x77): time.sleep(0.05)
    t0 = time.time(); scanned = None; last = None; seen = 0; screens = 0
    dif = lambda x, y: float(np.abs(x[::8, ::8].astype(float) - y[::8, ::8].astype(float)).mean())
    while time.time() - t0 < max_seconds:
        if pressed(0x79):
            while pressed(0x79): time.sleep(0.05)
            print('Cancelado.'); return False
        if pressed(0x77) and time.time() - t0 > 1.5: break
        a, m = grab()
        settled = last is not None and dif(a, last) < 0.6          # a tela parou (a animação da troca de aba acabou)
        last = a
        # só lê com a tela parada (quadros no meio da animação de troca de aba vêm incompletos) e diferente do último lido
        if settled and (scanned is None or dif(a, scanned) > 0.2):
            scanned = a
            t1 = time.time(); found, ncell = scan_inventory_image(a)
            print(f'  leitura: {ncell} itens na tela, {len(found)} materiais reconhecidos ({time.time() - t1:.1f}s)')
            if ncell:
                screens += 1
                for k, v in found.items(): inv[k] = max(inv.get(k, 0), v)
                if len(found) <= 2: dump_debug(a, 'inv', [f'itens={ncell} reconhecidos={len(found)}'])
                if len(inv) != seen:
                    seen = len(inv); print(f'  {seen} materiais lidos ({screens} telas)')
        time.sleep(0.3)
    while pressed(0x77): time.sleep(0.05)
    return True

def run_inventory():
    print('Escaneando inventário... (F10 cancela)')
    time.sleep(1.0)
    inv = {}; ounce = None; OZ[0] = None
    a, m = grab()
    os.makedirs(os.path.join(HERE, 'debug'), exist_ok=True)
    Image.fromarray(a.astype('uint8')).save(os.path.join(HERE, 'debug', 'inventario.png'))
    if OCR: ounce = read_ounce(a)
    if sp_pad.get_pad():
        time.sleep(2.5)    # o jogo troca pra interface de controle depois que o controle virtual aparece
    meth = find_input_method(m)
    if meth is None:
        print('  O jogo ignorou tecla e clique simulados. Modo manual: você rola e troca de aba, eu leio.')
        if not live_capture(inv): return
    elif meth == 'click':
        for i, fx in enumerate(TAB_X):
            if stop_requested(): print('Cancelado.'); return
            click(m['left'] + m['width'] * fx, m['top'] + m['height'] * TAB_Y); time.sleep(1.0)
            settle(2.5); scan_tab(inv, f'aba {i + 1}')
    else:
        sig = tabview
        seen = []
        def visited(im): return any(np.abs(sig(im) - x).mean() < 3 for x in seen)
        def step(btn):
            a0, _m = grab(); key(btn); t0 = time.time()
            while time.time() - t0 < 2.0:
                time.sleep(0.15); a1, _m = grab()
                if tab_changed(a0, a1): return settle(2.5)
            return None
        cur = settle(2.5); n = 0
        for direction in ('E', 'Q'):   # vai pra frente até o fim (ou voltar ao início) e depois pra trás
            while n < 14:
                if stop_requested(): print('Cancelado.'); return
                if not visited(cur):
                    seen.append(sig(cur)); n += 1; scan_tab(inv, f'aba {n}')
                nxt = step(direction)
                if nxt is None or visited(nxt): break
                cur = nxt
            if direction == 'E':
                for _ in range(n + 1):    # volta ao ponto de partida pra varrer o que ficou antes
                    nxt = step('Q')
                    if nxt is None: break
                    cur = nxt
                    if not visited(cur): break
    ounce = OZ[0] or ounce
    if ounce: inv['1'] = ounce
    print(f'Total: {len(inv)} materiais.' + ('' if ounce else ' (Ounce não lido; digite no app.)'))
    emit({'inv': inv})

def screen_changed(a, b):
    return np.abs(a[::8, ::8].astype(float) - b[::8, ::8].astype(float)).mean() > 3

LEARNED = {}
ALIAS_FILE = os.path.join(HERE, 'sp_aliases.json')
try: LEARNED.update(json.load(open(ALIAS_FILE, encoding='utf-8')))
except Exception: pass
DEBUG_DIR = os.path.join(HERE, 'sp_debug'); _dumps = [0]

def _ocr_img(im, sc=1): return ocr_text(im, sc)

def learn_alias(raw, name):
    """Na aba Identidade o cabeçalho é 'Nome real | Título' (ex.: 'Alice | Detetive'). Guarda o nome real
    pra reconhecer o personagem nas abas que só mostram o nome real (Métodos)."""
    t = norm_t(raw)
    if '|' not in raw: return
    left = norm_t(raw.split('|')[0])
    left = re.sub(r'^(identidade|motivo|metodos)\s*', '', left).strip()
    right = re.sub(r'^(identidade|motivo|metodos)\s*', '', norm_t(raw.split('|', 1)[1])).strip() if name else ''
    for key in (left, right):   # a aba Métodos mostra a 2ª linha do cabeçalho (nome ou título): aprende as duas
        if 3 <= len(key) <= 30 and key not in LEARNED and name and key != norm_t(name):
            LEARNED[key] = name
    if True:
        try: json.dump(LEARNED, open(ALIAS_FILE, 'w', encoding='utf-8'), ensure_ascii=False)
        except Exception: pass

def norm_t(s):
    import unicodedata
    s = unicodedata.normalize('NFKD', str(s or '')); s = ''.join(ch for ch in s if not unicodedata.combining(ch))
    return re.sub(r'\s+', ' ', s.lower()).strip()

def dump_debug(a, name, lines):
    """Salva a tela e o que o OCR leu, pra eu calibrar quando algo não é lido."""
    if _dumps[0] >= 14: return
    _dumps[0] += 1
    try:
        os.makedirs(DEBUG_DIR, exist_ok=True)
        tag = f'{int(time.time())}_{re.sub(r"[^A-Za-z0-9]", "", name or "semnome")}'
        Image.fromarray(a.astype('uint8')).save(os.path.join(DEBUG_DIR, tag + '.png'))
        open(os.path.join(DEBUG_DIR, tag + '.txt'), 'w', encoding='utf-8').write('\n'.join(map(str, lines)))
        print(f'     (tela salva em sp_debug\\{tag}.png)')
    except Exception as ex:
        print('     não consegui salvar debug:', ex)

LAST_KIND = [None]
def read_current_char(chars, ok=None, fails=None, force=None):
    """Lê o que estiver visível (a aba aberta) do personagem atual e junta com o já lido dele."""
    a, m = grab()
    hdr = crop(a, .02, 0, .30, .10)
    raw = ocr_text(hdr, 2); name = match_name(raw, CHARS, LEARNED)
    if not name and force and 'todo' in norm_t(raw): name = force      # tela Métodos mostra só o título: usa o personagem já conhecido
    if not name:
        print('  não reconheci o nome em:', raw.strip()[:40] or '(vazio)'); dump_debug(a, None, ['cabeçalho: ' + raw]); return chars, None
    if '|' in raw: learn_alias(raw, name)
    if ok is not None and name in ok: return chars, name        # já lido nesta passada
    e = dict(chars.get(name) or {}); dbg = []; got = []; LAST_KIND[0] = None
    # descobre a aba pelo CONTEÚDO da tela (pílulas dos Métodos / dígitos grandes do nível), não só pelo cabeçalho
    sk = None
    on_met = 'todo' in norm_t(raw)                              # cabeçalho 'Métodos'
    if on_met:
        for _try in range(3):                                   # tela 'Ver Métodos': lista com Lv.N; tenta de novo se a leitura falhar
            sk = sp_chars.read_methods_list(a, _ocr_img, dbg)
            if sk: break
            time.sleep(0.8); a, m = grab()
    else:
        sk = sp_chars.read_methods(a, _ocr_img, dbg)
    if sk and len(sk) >= 4:
        e['s'] = sk; LAST_KIND[0] = 's'; got.append('métodos ' + ' '.join(f'{k}={v}' for k, v in sk.items()))
    elif not on_met:
        lv = sp_chars.read_level(a, _ocr_img, dbg)
        if lv:
            e['lv'] = lv[0]; LAST_KIND[0] = 'lv'
            if lv[1]: e['cap'] = lv[1]
            got.append(f'nível {lv[0]}' + (f' (teto {lv[1]})' if lv[1] else ''))
        else:
            wp = sp_chars.read_motive(a, _ocr_img, dbg)
            if wp: e['wp'] = wp[0]; LAST_KIND[0] = 'wp'; got.append(f'Motive {wp[0]}' + (f'/{wp[1]}' if wp[1] else ''))
            else:
                try:                                              # Motive ainda não ativado: o painel mostra 'Inativo'
                    H_, W_, _c = a.shape
                    ina = norm_t(ocr_text(crop(a, .78, .565, .97, .625), 3))
                    if 'inativ' in ina or 'inatlv' in ina: e['wp'] = 0; LAST_KIND[0] = 'wp'; got.append('Motive inativo (0)')
                except Exception: pass
    chars[name] = e
    if got:
        print(f'  {name}: ' + ', '.join(got))
        if ok is not None: ok.add(name)
    elif fails is not None:
        fails[name] = fails.get(name, 0) + 1
        if fails[name] == 3:                                   # só reclama depois de 3 tentativas com a tela parada
            print(f'  {name}: nada reconhecido nesta aba')
            print('     OCR bruto:', ' || '.join(str(t)[:40] for t in dbg[:5]))
            dump_debug(a, name, ['cabeçalho: ' + raw] + dbg)
    else:
        print(f'  {name}: nada reconhecido nesta aba')
        dump_debug(a, name, ['cabeçalho: ' + raw] + dbg)
    return chars, name

def settle(max_wait=4.0):
    """Espera a animação de troca de personagem acabar (duas capturas seguidas iguais)."""
    prev, _m = grab(); t0 = time.time()
    while time.time() - t0 < max_wait:
        time.sleep(0.25); cur, _m = grab()
        if not screen_changed(prev, cur): return cur
        prev = cur
    return prev

def header_name():
    a, _m = grab()
    return match_name(ocr_text(crop(a, .02, 0, .30, .10), 2), CHARS, LEARNED)

ADV = [None]   # (método, tempo) que funcionou
def try_advance(before):
    """Tenta passar pro próximo personagem com E, de várias formas. Sucesso = o nome no cabeçalho mudou."""
    global FG_HWND
    pads = [('pad:' + b, .12) for b in ('RB', 'RT', 'RIGHT', 'LB', 'LT', 'LEFT')] if sp_pad.get_pad() else []
    combos = [ADV[0]] if ADV[0] else pads + [('sc', .12), ('sc', .3), ('vk', .12), ('kbe', .12), ('post', .12), ('vk', .3), ('sc', .04)]
    for meth, hold in combos:
        try:
            if FG_HWND: user32.SetForegroundWindow(FG_HWND)
        except Exception: pass
        time.sleep(0.15); key('E', hold, meth); time.sleep(0.9); settle(3.0)
        now = header_name()
        if now and now != before:
            if ADV[0] is None: print(f'  (troca automática funcionou: {meth}, {hold}s)')
            ADV[0] = (meth, hold); return True
    return False

# ---------------- modo automático com controle virtual ----------------
TAB_PAIRS = [('DOWN', 'UP'), ('RT', 'LT'), ('RIGHT', 'LEFT'), ('RB', 'LB')]
def pad_step(btn):
    key('E', .12, 'pad:' + btn); time.sleep(0.35); settle(2.5)

def find_tab_buttons(chars, name, adv):
    """Descobre qual botão troca de aba (Identidade/Motivo/Métodos) sem trocar de personagem."""
    kind0 = LAST_KIND[0]
    for f, b in TAB_PAIRS:
        if adv in (f, b): continue
        for btn, other in ((f, b), (b, f)):
            pad_step(btn)
            n2 = header_name()
            if n2 and n2 != name:            # esse botão troca de personagem: volta
                pad_step(other); continue
            chars, n2 = read_current_char(chars)
            if n2 == name and LAST_KIND[0] and LAST_KIND[0] != kind0:
                print(f'  (abas: {btn}/{other})'); return chars, (btn, other)
    return chars, None

def hdr_raw():
    a, _m = grab()
    return norm_t(ocr_text(crop(a, .02, 0, .30, .10), 2))

def pad_until(btn, cond, tries=3):
    """Aperta o botão e confere (pelo cabeçalho) a cada 0,15 s se a tela mudou como esperado (até 1,6 s); repete se o jogo ignorou o toque."""
    for k in range(tries):
        key('E', .12, 'pad:' + btn); t0 = time.time()
        while time.time() - t0 < 1.6:
            time.sleep(0.15)
            if cond(): settle(1.5); return True
    return False

def full_pass(chars):
    """Roteiro por personagem (começa na aba Identidade do 1º):
    lê Identidade > LS abre 'Ver Métodos' (lê) > B volta > DOWN vai pro Motive (lê) > RB próximo personagem > UP volta pra Identidade.
    Cada passo confere o cabeçalho da tela e repete o botão se o jogo ignorou."""
    pad = sp_pad.get_pad()
    if not pad: return None
    settle(3.0)
    chars, first = read_current_char(chars)
    if not first: print('  Não reconheci o personagem na tela. Abra a tela de um personagem (aba Identidade) e aperte F9.'); return None
    seen = []; bad = 0; tc = time.time()
    for _ in range(60):
        if stop_requested(): print('Cancelado.'); return chars
        if 'identidade' not in hdr_raw() and not pad_until('UP', lambda: 'identidade' in hdr_raw()):
            _a, _m = grab(); dump_debug(_a, 'sem_identidade', ['cabeçalho: ' + hdr_raw()])
            print('  Não consegui voltar pra aba Identidade (provável fim da lista); parando. Cabeçalho:', hdr_raw()[:40]); break
        chars, name = read_current_char(chars)                    # Identidade: nível
        if not name:
            bad += 1
            if bad >= 3: print('  Perdi o personagem na tela; parando.'); break
            continue
        bad = 0
        if name in seen: print('  Voltou a um personagem já lido: fim da lista.'); break
        seen.append(name)
        if pad_until('LS', lambda: 'todo' in hdr_raw()):          # Ver Métodos
            chars, n2 = read_current_char(chars, None, None, name)
            if not pad_until('B', lambda: 'todo' not in hdr_raw()): print(f'  {name}: não consegui sair da tela de Métodos; parando.'); break
        else: print(f'  {name}: a tela de Métodos não abriu com o LS (pulei os Métodos).')
        if pad_until('DOWN', lambda: 'motivo' in hdr_raw()):      # Motive
            chars, _n = read_current_char(chars, None, None, name)
        else: print(f'  {name}: não cheguei na aba Motive com o botão pra baixo.')
        before = hdr_raw(); print(f'     ({time.time() - tc:.1f}s)'); tc = time.time()
        if not pad_until('RB', lambda: hdr_raw() != before):      # próximo personagem (continua na aba Motive)
            print('  Último personagem lido: fim da lista.'); break
    return chars

# ---------------- Lista de Personagens: nível de todos numa captura ----------------
PORT_FILE = os.path.join(HERE, 'sp_portraits.json')
def load_refs():
    try: return json.load(open(PORT_FILE, encoding='utf-8'))
    except Exception: return {}

def save_refs(refs):
    json.dump({k: [[round(x, 4) for x in v] for v in L[-3:]] for k, L in refs.items()}, open(PORT_FILE, 'w', encoding='utf-8'))

def ask_labels(items, names):
    """Janela pra rotular retratos desconhecidos (só na 1ª vez). items: [(PIL img, nível)]. Retorna [nome|None]."""
    import tkinter as tk
    from PIL import ImageTk
    res = [None] * len(items); i = [0]
    root = tk.Tk(); root.title('SP Scanner: quem é este personagem?'); root.attributes('-topmost', True); root.configure(bg='#16120f')
    info = tk.Label(root, fg='#f1e8da', bg='#16120f', font=('Segoe UI', 11)); info.pack(pady=(10, 4))
    pic = tk.Label(root, bg='#16120f'); pic.pack()
    grid = tk.Frame(root, bg='#16120f'); grid.pack(padx=10, pady=10)
    def show():
        if i[0] >= len(items): root.destroy(); return
        im, lv = items[i[0]]
        ph = ImageTk.PhotoImage(im.resize((150, int(150 * im.height / max(1, im.width))))); pic.configure(image=ph); pic.image = ph
        info.configure(text=f'Retrato {i[0] + 1} de {len(items)} (Nv. {lv}). Clique no nome. Isso só é pedido uma vez.')
    def pick(n):
        res[i[0]] = n; i[0] += 1; show()
    for k, n in enumerate(sorted(names) + ['Pular']):
        tk.Button(grid, text=n, width=16, command=lambda n=n: pick(None if n == 'Pular' else n),
                  bg='#2a231e', fg='#f1e8da', activebackground='#d4b06a', relief='flat').grid(row=k // 4, column=k % 4, padx=3, pady=3)
    show(); root.mainloop()
    return res

def run_roster():
    if not OCR: print('OCR do Windows não disponível.'); return
    a, m = grab(); img = Image.fromarray(a.astype('uint8'))
    left = img.crop((0, 0, int(img.width * .45), img.height))
    words = ocr(left, 2)
    refs = load_refs()
    cards, colp, rowp = sp_grid.read_grid(img, words, refs, ocr)
    if len(cards) < 2:
        print('  Não achei a grade "Lista de Personagens" (retratos com "Nv. X").')
        print('  Abra: Experimento Mental > um Projeto > Lista de Personagens (ou a lista ao montar o time) e aperte F6.')
        dump_debug(a, 'lista', [str(w) for w in words[:60]]); return
    unk = [c for c in cards if not (c['score'] >= .82 and c['score'] - c['second'] >= .10)]
    if unk:
        print(f'  {len(unk)} retrato(s) novo(s): abrindo janela pra você dizer quem é (só desta vez).')
        crops = [(sp_grid.portrait(img, c['cx'], c['ty'], colp, rowp), c['lv']) for c in unk]
        labels = ask_labels(crops, CHARS)
        for c, n in zip(unk, labels):
            c['best'] = n
            if n: refs.setdefault(n, []).append(list(map(float, c['vec'])))
        save_refs(refs)
    out = {}; used = set()
    for c in sorted(cards, key=lambda c: -c['score']):
        n = c['best']
        if not n or n in used: continue
        used.add(n); out[n] = {'lv': c['lv']} if c['lv'] else {'own': 1}
    for n, e in out.items(): print(f'  {n}: ' + (f'Nv. {e["lv"]}' if e.get('lv') else 'nível não lido'))
    print(f'{len(out)} personagens lidos de {len(cards)} retratos.')
    emit({'chars': out})

def run_characters():
    global FG_HWND
    if not OCR:
        print('OCR do Windows não disponível. Rode iniciar.bat de novo pra instalar o pacote winrt.'); return
    FG_HWND = user32.GetForegroundWindow()
    print('Escaneando personagens... Vou tentar passar de personagem sozinho (tecla E); se o jogo não deixar, você troca à mão.')
    print('  >>> Abra a tela do 1º personagem numa aba (Identidade, Métodos ou Motivo). Com controle virtual ele faz tudo sozinho (Identidade, Métodos e Motive de cada um).')
    print('  >>> F9 de novo termina; F10 cancela. Se algo não for lido, a tela é salva em sp_debug: me mande a pasta.')
    while pressed(0x78): time.sleep(0.05)
    if sp_pad.get_pad():
        print('  Testando o controle virtual...')
        got = full_pass({})
        if got is not None:
            print(f'{len([1 for v in got.values() if v])} personagens lidos.')
            emit({'chars': {k: v for k, v in got.items() if v}}); return
        print('  Sigo no modo de antes (tecla E simulada ou você troca de personagem).')
    chars = {}; t0 = time.time(); prev = None; stable = 0; ok = set(); fails = {}
    auto = True; order = []; steps = 0
    while time.time() - t0 < 900:
        if pressed(0x79):
            while pressed(0x79): time.sleep(0.05)
            print('Cancelado.'); return
        if pressed(0x78) and time.time() - t0 > 1.5: break
        a, _m = grab()
        stable = stable + 1 if prev is not None and not np.abs(a[::8, ::8].astype(float) - prev[::8, ::8].astype(float)).mean() > 6 else 0
        prev = a
        if stable == 3 or (stable > 3 and stable % 6 == 0):           # tela parada ~1 s
            chars, name = read_current_char(chars, ok, fails)
            done = name and (name in ok or fails.get(name, 0) >= 3)
            if name and name not in order: order.append(name)
            if auto and name and (done or stable >= 9):
                if len(order) >= 3 and steps > 0 and order.count(name) and name == order[0] and steps >= len(order):
                    print('  Voltou ao primeiro personagem: fim da lista.'); break
                steps += 1
                if steps > 40: break
                if try_advance(name): prev = None; stable = 0; continue
                auto = False
                print('  O jogo não aceitou a tecla E simulada. Troque de personagem você mesmo (E ou clique); eu continuo lendo. F9 termina.')
        time.sleep(0.35)
    while pressed(0x78): time.sleep(0.05)
    print(f'{len([1 for v in chars.values() if v])} personagens lidos.')
    emit({'chars': {k: v for k, v in chars.items() if v}})

def run_gear():
    """F5: lê set, raridade das 4 peças e epifania da tela de equipamento de cada personagem (passa com RB)."""
    global FG_HWND
    if not OCR: print('OCR do Windows não disponível.'); return
    FG_HWND = user32.GetForegroundWindow()
    print('Escaneando equipamento... Abra o 1º personagem (qualquer aba) e aperte F5.')
    print('  >>> Eu passo de personagem sozinho (RB). F5 de novo termina; F10 cancela. Telas não lidas vão pra sp_debug.')
    while pressed(0x74): time.sleep(0.05)
    if not sp_pad.get_pad(): print('  Controle virtual indisponível: o F5 precisa dele pra passar de personagem.'); return
    print('  Controle virtual criado: o jogo troca pra interface de controle e pode voltar pra tela inicial. Vou até a Simulação sozinho...')
    time.sleep(2.5); settle(3.0)
    def on_sim(): return 'simula' in hdr_raw()
    def goto_sim():
        if on_sim(): return True
        for btn in ('DOWN',) * 6 + ('UP',) * 12:
            pad_step(btn); settle(2.0)
            if on_sim(): return True
        return False
    if not goto_sim():
        a = settle(2.0); dump_debug(a, 'sem_simulacao', ['cabeçalho: ' + hdr_raw()])
        print('  Não achei a tela Simulação (equipamento). Cabeçalho:', hdr_raw()[:40]); return
    chars = {}; seen = []; shot = False; last = None
    def panel_still(max_wait=4.0):
        """Espera o painel (peças + epifania) parar de carregar: duas capturas seguidas iguais, de 0,2 em 0,2 s."""
        prev, _m = grab(); t0 = time.time()
        while time.time() - t0 < max_wait:
            time.sleep(0.2); cur, _m = grab(); H_, W_, _c = cur.shape
            if not screen_changed(prev[int(.12 * H_):int(.80 * H_), int(.38 * W_):int(.86 * W_)], cur[int(.12 * H_):int(.80 * H_), int(.38 * W_):int(.86 * W_)]): return cur
            prev = cur
        return prev
    def who(a_):
        r_ = ocr_text(crop(a_, .02, 0, .30, .10), 2); n_ = match_name(r_, CHARS, LEARNED)
        if not n_ and ':' in r_: n_ = match_name(r_.split(':', 1)[1], CHARS, LEARNED)
        return r_, n_
    a = settle(3.0)
    for _ in range(60):
        if stop_requested(): print('Cancelado.'); return
        t0 = time.time()
        raw, name = who(a)
        if not name: print('  não reconheci o personagem em:', raw.strip()[:40] or '(vazio)'); dump_debug(a, None, ['cabeçalho: ' + raw]); break
        if name in seen and name != last: print('  Voltou a um personagem já lido: fim da lista.'); break
        a = panel_still(); t1 = time.time()
        g = sp_gear.read_equipment(a, lambda im: ocr_text(im, 3)); t2 = time.time()
        if not shot: dump_debug(a, name + '_equip', ['amostra da tela de equipamento (modo controle)']); shot = True
        seen.append(name); last = name; chars[name] = {'gear': g}
        print(f"  {name}: set {g['set'] or '-'} {g['n']}/4, raridades {g['rar']}, epifania {g['ep'] or '-'}")
        if pressed(0x74): break
        moved = False
        for _try in range(3):                                     # RB; confere o nome a cada 0,25 s (até 4 s); repete se o jogo ignorou
            key('E', .12, 'pad:RB'); t3 = time.time()
            while time.time() - t3 < 4:
                time.sleep(0.25); a = grab()[0]; r2, n2 = who(a)
                if n2 and n2 != name: moved = True; break
            if moved: break
        print(f'     ({time.time() - t0:.1f}s: carregar {t1 - t0:.1f}, ler {t2 - t1:.1f}, passar {time.time() - t2:.1f})')
        if not moved: print('  Não passou de personagem: fim da lista.'); break
        if not on_sim() and not goto_sim(): print('  Saiu da Simulação e não consegui voltar; parando.'); break
        a = grab()[0]
    print(f'{len(chars)} personagens lidos.')
    if chars: emit({'chars': chars})

def main():
    print(__doc__)
    print(f'SP Scanner build {BUILD}')
    auto_update()
    print('OCR do Windows:', 'ok' if OCR else 'indisponível (só inventário)')
    print('Aguardando F5 (equipamento), F6 (níveis), F7 (conta), F8 (inventário), F9 (personagens) ou F10 (sair)...')
    while True:
        if pressed(0x74): run_gear(); sp_pad.release(); print('\nAguardando F5 / F6 / F7 / F8 / F9 / F10...')
        elif pressed(0x75): run_roster(); sp_pad.release(); print('\nAguardando F6 / F7 / F8 / F9 / F10...')
        elif pressed(0x76): run_account(); print('\nAguardando F6 / F7 / F8 / F9 / F10...')
        elif pressed(0x77): run_inventory(); sp_pad.release(); print('\nAguardando F6 / F7 / F8 / F9 / F10...')
        elif pressed(0x78): run_characters(); sp_pad.release(); print('\nAguardando F6 / F7 / F8 / F9 / F10...')
        elif pressed(0x79): break
        time.sleep(0.05)
    sp_pad.release()

if __name__ == '__main__':
    if not getattr(sys, 'frozen', False) and not ctypes.windll.shell32.IsUserAnAdmin():
        ctypes.windll.shell32.ShellExecuteW(None, 'runas', sys.executable, f'"{os.path.abspath(__file__)}"', HERE, 1)
        sys.exit()
    try:
        main()
    except Exception as e:
        import traceback; traceback.print_exc(); input('Erro. Enter pra fechar.')
