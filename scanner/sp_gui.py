"""SP Scanner (janela): botões em vez de teclas F, log na tela e atualização pelo próprio app.

Usa as funções de sp_scanner.py (leitura por OCR, controle virtual). As teclas F5 a F10 continuam funcionando.
"""
import ctypes, io, json, os, queue, sys, threading, time
import tkinter as tk
from tkinter import ttk

LOGQ = queue.Queue()

class QW(io.TextIOBase):
    def write(self, s):
        if s: LOGQ.put(s)
        return len(s or '')
    def flush(self): pass

sys.stdout = QW(); sys.stderr = QW()          # o exe sem console não tem stdout: tudo vai pro log da janela

import sp_scanner as S
import ww_scanner as W
import ww_echoes as WE
import ww_inv as WI

BG, RAIL, CARD, CARD2, CARD3 = '#16120f', '#110e0b', '#1f1a16', '#2a231e', '#332b25'
LINE, INK, MU, GOOD, BAD = '#362d26', '#f1e8da', '#a3968a', '#93c99c', '#e2826f'
ON_ACC = '#1a140d'
ACCS = {'sp': '#d4b06a', 'ww': '#5fc4b3', None: '#d4b06a'}
UI, DISP = 'Segoe UI', 'Georgia'
ASSETS = os.path.join(getattr(sys, '_MEIPASS', os.path.dirname(os.path.abspath(__file__))), 'assets')

def mix(a, b, t):
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(pa, pb))

def rr(c, x1, y1, x2, y2, r, **kw):
    """retângulo arredondado no canvas"""
    p = [x1 + r, y1, x2 - r, y1, x2, y1, x2, y1 + r, x2, y2 - r, x2, y2, x2 - r, y2, x1 + r, y2, x1, y2, x1, y2 - r, x1, y1 + r, x1, y1]
    return c.create_polygon(p, smooth=True, **kw)

class Btn(tk.Canvas):
    """Botão arredondado com hover. kind: 'pri' (cor do jogo), 'sec', 'ghost'."""
    ALL = []
    def __init__(self, parent, text, command, kind='sec', w=120, h=36, size=10, bold=True):
        super().__init__(parent, width=w, height=h, bg=parent['bg'], highlightthickness=0, bd=0)
        self.text, self.command, self.kind, self.w, self.h = text, command, kind, w, h
        self.font = (UI, size, 'bold' if bold else 'normal'); self.hover = False; self.enabled = True; self.acc = AC_NOW[0]
        self.bind('<Enter>', lambda e: self._set(hover=True)); self.bind('<Leave>', lambda e: self._set(hover=False))
        self.bind('<ButtonRelease-1>', self._click); Btn.ALL.append(self); self.draw()
    def _set(self, **k):
        for a, v in k.items(): setattr(self, a, v)
        self.configure(cursor='hand2' if self.enabled else 'arrow'); self.draw()
    def _click(self, e):
        if self.enabled and 0 <= e.x <= self.w and 0 <= e.y <= self.h: self.command()
    def state(self, on): self._set(enabled=on)
    def settext(self, t): self.text = t; self.draw()
    def draw(self):
        self.delete('all'); a = self.acc
        if not self.enabled:
            f, fg, ol = CARD, mix(MU, CARD, .45), LINE
        elif self.kind == 'pri':
            f, fg, ol = (mix(a, '#ffffff', .18) if self.hover else a), ON_ACC, None
        elif self.kind == 'sec':
            f, fg, ol = (CARD3 if self.hover else CARD2), INK, None
        else:
            f, fg, ol = (CARD2 if self.hover else BG), (INK if self.hover else MU), LINE
        rr(self, 1, 1, self.w - 1, self.h - 1, 10, fill=f, outline=ol or f)
        self.create_text(self.w / 2, self.h / 2, text=self.text, fill=fg, font=self.font)

AC_NOW = [ACCS[None]]

def set_accent(color):
    AC_NOW[0] = color
    for b in Btn.ALL:
        try: b.acc = color; b.draw()
        except tk.TclError: pass
    for t in Toggle.ALL:
        try: t.draw()
        except tk.TclError: pass

class Toggle(tk.Canvas):
    """Interruptor com texto, ligado a uma BooleanVar"""
    ALL = []
    def __init__(self, parent, text, var):
        Toggle.ALL.append(self); super().__init__(parent, width=190, height=26, bg=parent['bg'], highlightthickness=0, bd=0, cursor='hand2')
        self.var, self.text = var, text; self.bind('<Button-1>', lambda e: (var.set(not var.get()), self.draw())); self.draw()
    def draw(self):
        self.delete('all'); on = bool(self.var.get())
        rr(self, 1, 3, 37, 23, 10, fill=AC_NOW[0] if on else CARD3, outline=AC_NOW[0] if on else LINE)
        x = 27 if on else 11; self.create_oval(x - 7, 6, x + 7, 20, fill=ON_ACC if on else MU, width=0)
        self.create_text(46, 13, text=self.text, fill=INK, anchor='w', font=(UI, 10))

class Card(tk.Frame):
    """Cartão com cantos arredondados; coloque os filhos em .body"""
    def __init__(self, parent, bg=CARD, r=14, pad=14, border=LINE, **kw):
        super().__init__(parent, bg=parent['bg'], **kw)
        self.cv = tk.Canvas(self, bg=parent['bg'], highlightthickness=0, bd=0); self.cv.place(x=0, y=0, relwidth=1, relheight=1)
        self.body = tk.Frame(self, bg=bg); self.fill, self.r, self.pad, self.border, self.hl = bg, r, pad, border, None
        self.body.place(x=pad, y=pad, relwidth=1, relheight=1, width=-2 * pad, height=-2 * pad)
        self.cv.bind('<Configure>', lambda e: self.paint(e.width, e.height))
    def paint(self, w, h):
        self.cv.delete('all'); rr(self.cv, 1, 1, w - 1, h - 1, self.r, fill=self.fill, outline=self.hl or self.border)
        self.body.lift()
    def highlight(self, color): self.hl = color; self.paint(self.cv.winfo_width(), self.cv.winfo_height())

SP_SCANS = [
    ('Equipamento', 0x74, S.run_gear, 'Abra o 1º personagem (qualquer aba). Lê set, raridade das 4 peças e epifania de todos.'),
    ('Níveis (lista)', 0x75, S.run_roster, 'Abra a "Lista de Personagens" (grade de retratos com Nv.). Lê o nível de todos de uma vez.'),
    ('Conta', 0x76, S.run_account, 'Abra a tela de Reputação (ou Combat Training). Lê Reputação, EXP, Crise, Vitalidade e Ounce.'),
    ('Inventário', 0x77, S.run_inventory, 'Abra o Inventário em qualquer aba. Passa pelas abas e rola sozinho.'),
    ('Personagens', 0x78, S.run_characters, 'Abra o 1º personagem na aba Identidade. Lê nível, Métodos e Motive de todos.'),
]

WW_SCANS = [
    ('Personagens (nível e arma)', 0x74, W.run_chars, 'Abra o menu do Ressonador (tecla C) com um personagem à mostra. Lê nome, nível e arma de todos, trocando de personagem sozinho.'),
    ('Ecos (bolsa)', 0x75, WE.run_echoes, 'Abra a bolsa de Ecos com o 1º eco (canto superior esquerdo) selecionado. Lê nome, custo, nível e atributos de cada eco. Versão de teste.'),
    ('Materiais (bolsa)', 0x76, WI.run_inventory, 'Abra a bolsa na aba de materiais com o 1º item (canto superior esquerdo) selecionado. Lê nome e quantidade de cada item. Versão de teste.'),
]


class App:
    def __init__(self):
        self.root = r = tk.Tk()
        r.title(f'Gacha Scanner'); r.configure(bg=BG); r.geometry('1000x680'); r.minsize(900, 620)
        try:
            self.ico = tk.PhotoImage(file=os.path.join(ASSETS, 'icon.png')); r.iconphoto(True, self.ico)
            self.ico_s = tk.PhotoImage(file=os.path.join(ASSETS, 'icon96.png')).subsample(2, 2)
            self.gimg = {g: tk.PhotoImage(file=os.path.join(ASSETS, f'{g}.png')) for g in ('sp', 'wuwa')}
        except Exception: self.ico = self.ico_s = None; self.gimg = {}
        st = ttk.Style(r); st.theme_use('clam')
        st.configure('TLabel', background=CARD, foreground=INK, font=(UI, 10))
        st.configure('TCheckbutton', background=CARD, foreground=INK, font=(UI, 10), focuscolor=CARD, indicatorcolor=CARD2, bordercolor=LINE, lightcolor=CARD2, darkcolor=CARD2, indicatormargin=(0, 0, 6, 0))
        st.map('TCheckbutton', background=[('active', CARD)], indicatorcolor=[('selected', '#d4b06a'), ('active', CARD3)], foreground=[('active', INK)])
        st.configure('TSpinbox', fieldbackground=CARD2, background=CARD2, foreground=INK, arrowcolor=MU, bordercolor=LINE, lightcolor=CARD2, darkcolor=CARD2, padding=4)
        st.configure('TCombobox', fieldbackground=CARD2, background=CARD2, foreground=INK, arrowcolor=MU, bordercolor=LINE, lightcolor=CARD2, darkcolor=CARD2, padding=4)
        st.map('TCombobox', fieldbackground=[('readonly', CARD2)], foreground=[('readonly', INK)], selectbackground=[('readonly', CARD2)], selectforeground=[('readonly', INK)])
        r.option_add('*TCombobox*Listbox.background', CARD2); r.option_add('*TCombobox*Listbox.foreground', INK)
        st.configure('Pg.Vertical.TScrollbar', background=CARD2, troughcolor=RAIL, bordercolor=RAIL, arrowcolor=MU, lightcolor=CARD2, darkcolor=CARD2, gripcount=0, arrowsize=12)
        st.map('Pg.Vertical.TScrollbar', background=[('active', CARD3), ('pressed', CARD3)])
        self.scans = []; self.out_file = S.OUT_FILE; self.game = None; self.busy = False; self.btns = []; self.cards = []
        self.cfg = self.load_cfg()
        self.delay = tk.IntVar(value=self.cfg.get('delay', 3))
        self.minlv = tk.StringVar(value=str(self.cfg.get('minlv', 0)))
        self.mini = tk.BooleanVar(value=self.cfg.get('mini', False))
        self.delay.trace_add('write', lambda *a: self.save_cfg()); self.minlv.trace_add('write', lambda *a: self.save_cfg()); self.mini.trace_add('write', lambda *a: self.save_cfg())
        self.status = tk.StringVar(); self.state_txt = tk.StringVar(value='Pronto')
        self.root_frame = tk.Frame(r, bg=BG); self.root_frame.pack(fill='both', expand=True)
        self.main = tk.Frame(self.root_frame, bg=BG)
        self.build_main()
        r.after(100, self.pump); r.after(60, self.tick); threading.Thread(target=self.hotkeys, daemon=True).start()
        threading.Thread(target=self.update_bg, daemon=True).start()
        S.ask_labels = self.ask_labels
        self.say(f'Gacha Scanner, build {S.BUILD}.\nOCR do Windows: {"ok" if S.OCR else "indisponível"}.\n\n')
        self.build_chooser()

    # ---------- cabeçalho (comum) ----------
    def header(self, parent, right=None):
        h = tk.Frame(parent, bg=RAIL); h.pack(fill='x')
        inner = tk.Frame(h, bg=RAIL); inner.pack(fill='x', padx=22, pady=14)
        if self.ico_s: tk.Label(inner, image=self.ico_s, bg=RAIL).pack(side='left', padx=(0, 12))
        tk.Label(inner, text='Gacha Scanner', bg=RAIL, fg=INK, font=(DISP, 19, 'bold')).pack(side='left')
        tk.Label(inner, text=f'build {S.BUILD}', bg=RAIL, fg=MU, font=(UI, 9)).pack(side='left', padx=(12, 0), pady=(6, 0))
        if right: right(inner)
        tk.Frame(parent, bg=LINE, height=1).pack(fill='x')
        return h

    # ---------- escolha do jogo ----------
    def build_chooser(self):
        self.root.title('Gacha Scanner'); set_accent(ACCS[None])
        self.main.pack_forget(); self.game = None; self.scans = []
        ch = self.chooser = tk.Frame(self.root_frame, bg=BG); ch.pack(fill='both', expand=True)
        self.header(ch)
        mid = tk.Frame(ch, bg=BG); mid.place(relx=.5, rely=.55, anchor='center')
        tk.Label(mid, text='Qual jogo vamos escanear?', bg=BG, fg=INK, font=(DISP, 26, 'bold')).pack()
        tk.Label(mid, text='Cada jogo tem seu scanner e seu arquivo de resultado. Depois é só colar no Planejador (Ctrl+V).', bg=BG, fg=MU, font=(UI, 10)).pack(pady=(6, 26))
        row = tk.Frame(mid, bg=BG); row.pack()
        for nome, g, img, ac, desc in (('Silver Palace', 'sp', 'sp', ACCS['sp'], 'Equipamento, níveis, conta,\ninventário e personagens'),
                                       ('Wuthering Waves', 'ww', 'wuwa', ACCS['ww'], 'Personagens (nível e arma)\ne ecos da bolsa')):
            c = Card(row, r=18, pad=18); c.configure(width=290, height=300); c.pack_propagate(False); c.pack(side='left', padx=12)
            b = c.body
            ring = tk.Canvas(b, width=116, height=116, bg=CARD, highlightthickness=0); ring.pack(pady=(10, 10))
            ring.create_oval(4, 4, 112, 112, fill=mix(ac, CARD, .8), outline=mix(ac, CARD, .35), width=2)
            if img in self.gimg: ring.create_image(58, 58, image=self.gimg[img])
            tk.Label(b, text=nome, bg=CARD, fg=INK, font=(DISP, 17, 'bold')).pack()
            tk.Label(b, text=desc, bg=CARD, fg=MU, font=(UI, 10), justify='center').pack(pady=(6, 14))
            btn = Btn(b, 'Escolher', lambda g=g: self.set_game(g), 'pri', w=170, h=38); btn.acc = ac; btn.draw(); btn.pack()
            for w in (c, c.cv, b, ring):
                w.bind('<Enter>', lambda e, c=c, ac=ac: c.highlight(ac)); w.bind('<Leave>', lambda e, c=c: c.highlight(None))
                w.bind('<Button-1>', lambda e, g=g: self.set_game(g))

    # ---------- tela do scanner ----------
    def build_main(self):
        m = self.main
        self.title_lbl = None
        def right(inner):
            Btn(inner, 'Trocar de jogo', self.back, 'ghost', w=130, h=34, bold=False).pack(side='right')
            self.pill = tk.Label(inner, text='', bg=RAIL, fg=AC_NOW[0], font=(UI, 10, 'bold')); self.pill.pack(side='right', padx=14)
        self.header(m, right)
        body = tk.Frame(m, bg=BG); body.pack(fill='both', expand=True, padx=22, pady=16)
        self.left = tk.Frame(body, bg=BG, width=350); self.left.pack(side='left', fill='y'); self.left.pack_propagate(False)
        self.right = tk.Frame(body, bg=BG); self.right.pack(side='left', fill='both', expand=True, padx=(16, 0))
        # opções
        oc = Card(self.right, r=14, pad=12); oc.configure(height=64); oc.pack(fill='x'); oc.pack_propagate(False)
        o = oc.body
        ttk.Label(o, text='Esperar').pack(side='left')
        ttk.Spinbox(o, from_=0, to=30, width=4, textvariable=self.delay).pack(side='left', padx=(8, 2)); ttk.Label(o, text='s').pack(side='left')
        self.minlv_box = tk.Frame(o, bg=CARD); self.minlv_box.pack(side='left', padx=(18, 0))
        ttk.Label(self.minlv_box, text='Eco: nível mín.').pack(side='left')
        ttk.Combobox(self.minlv_box, values=['0', '5', '10', '15', '20', '25'], width=3, textvariable=self.minlv, state='readonly').pack(side='left', padx=6)
        self.mini_cb = Toggle(o, 'Minimizar ao escanear', self.mini); self.mini_cb.pack(side='left', padx=18)
        # log
        lc = Card(self.right, r=14, pad=12, bg=RAIL); lc.pack(fill='both', expand=True, pady=(12, 0))
        lh = tk.Frame(lc.body, bg=RAIL); lh.pack(fill='x', pady=(0, 8))
        self.dot = tk.Canvas(lh, width=12, height=12, bg=RAIL, highlightthickness=0); self.dot.pack(side='left', pady=2)
        tk.Label(lh, textvariable=self.state_txt, bg=RAIL, fg=INK, font=(UI, 10, 'bold')).pack(side='left', padx=8)
        self.cancel = Btn(lh, 'Cancelar (F10)', self.do_cancel, 'sec', w=130, h=30, size=9); self.cancel.pack(side='right'); self.cancel.state(False)
        self.bar = tk.Canvas(lc.body, height=3, bg=RAIL, highlightthickness=0); self.bar.pack(fill='x', pady=(0, 8)); self.bar_x = 0
        wrap = tk.Frame(lc.body, bg=RAIL); wrap.pack(fill='both', expand=True)
        self.log = tk.Text(wrap, bg=RAIL, fg=INK, insertbackground=INK, relief='flat', font=('Consolas', 10), wrap='word', height=10, bd=0, padx=2, pady=2, spacing3=2, highlightthickness=0)
        sb = ttk.Scrollbar(wrap, command=self.log.yview, style='Pg.Vertical.TScrollbar'); self.log.configure(yscrollcommand=sb.set, state='disabled')
        sb.pack(side='right', fill='y'); self.log.pack(side='left', fill='both', expand=True)
        self.log.tag_configure('h', foreground=AC_NOW[0], font=('Consolas', 10, 'bold')); self.log.tag_configure('bad', foreground=BAD)
        self.log.tag_configure('ok', foreground=GOOD); self.log.tag_configure('mu', foreground=MU)
        # rodapé
        bot = tk.Frame(self.right, bg=BG); bot.pack(fill='x', pady=(12, 0))
        for t, c in (('Copiar último resultado', self.copy_all), ('Abrir pasta', self.open_dir), ('Verificar atualização', self.check_update)):
            Btn(bot, t, c, 'sec', w=170 if 'Copiar' in t else 130 if 'Abrir' in t else 160, h=34, bold=False).pack(side='left', padx=(0, 8))
        tk.Label(bot, textvariable=self.status, bg=BG, fg=MU, font=(UI, 9)).pack(side='right')

    def set_game(self, g):
        self.chooser.destroy(); self.game = g
        ww = g == 'ww'
        self.scans = WW_SCANS if ww else SP_SCANS
        self.out_file = W.OUT_FILE if ww else S.OUT_FILE
        set_accent(ACCS[g]); self.pill.configure(text='Wuthering Waves' if ww else 'Silver Palace', fg=ACCS[g])
        self.log.tag_configure('h', foreground=ACCS[g])
        self.root.title(f"{'Wuthering Waves' if ww else 'Silver Palace'} · Gacha Scanner")
        if ww: self.minlv_box.pack(side='left', padx=(18, 0), before=self.mini_cb)
        else: self.minlv_box.pack_forget()
        for c in self.cards: c.destroy()
        self.cards = []; self.btns = []
        for name, vk, fn, tip in self.scans:
            c = Card(self.left, r=14, pad=12); c.configure(height=100 if len(self.scans) > 2 else 118); c.pack(fill='x', pady=(0, 10)); c.pack_propagate(False); self.cards.append(c)
            b = c.body
            top = tk.Frame(b, bg=CARD); top.pack(fill='x')
            tk.Label(top, text=name, bg=CARD, fg=INK, font=(UI, 11, 'bold')).pack(side='left')
            tk.Label(top, text=f'F{vk - 0x6F}', bg=CARD2, fg=ACCS[g], font=(UI, 8, 'bold'), padx=6, pady=1).pack(side='left', padx=8)
            btn = Btn(top, 'Escanear', lambda n=name, f=fn: self.start(n, f), 'pri', w=96, h=30, size=9); btn.pack(side='right'); self.btns.append(btn)
            tk.Label(b, text=tip, bg=CARD, fg=MU, font=(UI, 9), wraplength=300, justify='left', anchor='w').pack(fill='x', pady=(6, 0))
        self.say('Escolha um scan. Também dá pra usar as teclas F com o jogo na frente; F10 cancela.\n\n')
        self.chooser = None
        self.main.pack(fill='both', expand=True)
    def back(self):
        if self.busy: return
        self.main.pack_forget(); self.build_chooser()

    # ---------- configurações lembradas entre aberturas ----------
    CFG = os.path.join(S.HERE, 'sp_gui_cfg.json')
    def load_cfg(self):
        try: return json.load(open(self.CFG, encoding='utf-8'))
        except Exception: return {}
    def save_cfg(self):
        try: d = int(self.delay.get())
        except Exception: return
        try: json.dump({'delay': d, 'mini': bool(self.mini.get()), 'minlv': int(self.minlv.get() or 0)}, open(self.CFG, 'w', encoding='utf-8'))
        except Exception: pass

    # ---------- log ----------
    def say(self, s):
        self.log.configure(state='normal')
        for ln in s.splitlines(True):
            t = ln.strip().lower()
            tag = 'h' if ln.startswith('---') else 'bad' if ('erro' in t or 'falha' in t or 'traceback' in t or 'não consegui' in t) else 'ok' if (t.startswith('salvo') or 'pronto pra' in t or 'copiado' in t) else 'mu' if t.startswith('(') else ''
            self.log.insert('end', ln, tag)
        self.log.see('end'); self.log.configure(state='disabled')
    def pump(self):
        try:
            while True: self.say(LOGQ.get_nowait())
        except queue.Empty: pass
        self.root.after(100, self.pump)
    def tick(self):   # barra de progresso indeterminada enquanto escaneia + bolinha de estado
        try:
            w = self.bar.winfo_width(); self.bar.delete('all'); self.bar.create_rectangle(0, 0, w, 3, fill=LINE, width=0)
            if self.busy:
                self.bar_x = (self.bar_x + 14) % (w + 120); self.bar.create_rectangle(self.bar_x - 120, 0, self.bar_x, 3, fill=AC_NOW[0], width=0)
            self.dot.delete('all'); self.dot.create_oval(1, 1, 11, 11, fill=AC_NOW[0] if self.busy else GOOD, width=0)
        except tk.TclError: return
        self.root.after(40 if self.busy else 400, self.tick)

    # ---------- scans ----------
    def set_busy(self, on):
        self.busy = on; self.state_txt.set('Escaneando…' if on else 'Pronto')
        for b in self.btns: b.state(not on)
        self.cancel.state(on)
        if on: self.tick()
    def start(self, name, fn):
        if self.busy: return
        self.set_busy(True); S.CANCEL[0] = False
        threading.Thread(target=self.work, args=(name, fn), daemon=True).start()
    def work(self, name, fn):
        try: d = max(0, int(self.delay.get()))
        except Exception: d = 5
        try: WE.MIN_LV[0] = int(self.minlv.get() or 0)
        except Exception: WE.MIN_LV[0] = 0
        print(f'--- {name} ---')
        if d:
            print(f'Vá pro jogo e deixe a tela aberta. Começo em {d}s...')
            for k in range(d, 0, -1):
                if S.CANCEL[0]: break
                time.sleep(1)
        if not S.CANCEL[0]:
            if self.mini.get(): self.root.after(0, self.root.iconify); time.sleep(0.8)   # a janela não pode aparecer na captura da tela
            try: fn()
            except Exception:
                import traceback; print(traceback.format_exc())
            try: S.sp_pad.release()
            except Exception: pass
        else: print('Cancelado.')
        print('\nPronto pra outro scan.\n')
        self.root.after(0, self.done)
    def done(self):
        self.set_busy(False); S.CANCEL[0] = False
        self.root.deiconify(); self.root.lift()
    def do_cancel(self):
        S.CANCEL[0] = True
        S.user32.keybd_event(0x79, 0, 0, 0); time.sleep(.15); S.user32.keybd_event(0x79, 0, 2, 0)   # toque em F10 pros laços que olham a tecla

    def hotkeys(self):
        held = set()
        while True:
            for name, vk, fn, _t in list(self.scans):
                down = bool(S.pressed(vk))
                if down and vk not in held and not self.busy:
                    held.add(vk); self.root.after(0, lambda n=name, f=fn: self.start(n, f))
                if not down: held.discard(vk)
            time.sleep(0.05)

    # ---------- rótulo de retratos (F6, 1ª vez), na janela principal ----------
    def ask_labels(self, items, names):
        ev = threading.Event(); res = [None] * len(items)
        def build():
            from PIL import ImageTk
            w = tk.Toplevel(self.root); w.title('Quem é este personagem?'); w.attributes('-topmost', True); w.configure(bg=BG)
            i = [0]; info = tk.Label(w, fg=INK, bg=BG, font=('Segoe UI', 11)); info.pack(pady=(10, 4))
            pic = tk.Label(w, bg=BG); pic.pack(); grid = tk.Frame(w, bg=BG); grid.pack(padx=10, pady=10)
            def show():
                if i[0] >= len(items): w.destroy(); return
                im, lv = items[i[0]]
                ph = ImageTk.PhotoImage(im.resize((150, int(150 * im.height / max(1, im.width))))); pic.configure(image=ph); pic.image = ph
                info.configure(text=f'Retrato {i[0] + 1} de {len(items)} (Nv. {lv}). Clique no nome. Só é pedido uma vez.')
            def pick(n): res[i[0]] = n; i[0] += 1; show()
            for k, n in enumerate(sorted(names) + ['Pular']):
                tk.Button(grid, text=n, width=16, command=lambda n=n: pick(None if n == 'Pular' else n), bg=CARD2, fg=INK,
                          activebackground=AC, relief='flat').grid(row=k // 4, column=k % 4, padx=3, pady=3)
            w.protocol('WM_DELETE_WINDOW', lambda: (w.destroy())); w.bind('<Destroy>', lambda e: ev.set() if e.widget is w else None)
            show(); self.root.deiconify(); w.lift()
        self.root.after(0, build); ev.wait()
        return res

    # ---------- utilitários ----------
    def copy_all(self):
        try:
            S.to_clipboard(open(self.out_file, encoding='utf-8').read()); print(os.path.basename(self.out_file), 'copiado. Cole (Ctrl+V) no Planejador, na página do jogo.')
        except Exception as e: print('Ainda não há resultado salvo:', e)
    def open_dir(self):
        try: os.startfile(S.HERE)
        except Exception as e: print('Não consegui abrir a pasta:', e)
    def check_update(self):
        if self.busy: return
        threading.Thread(target=S.auto_update, daemon=True).start()
    def update_bg(self):
        S.auto_update()
        self.root.after(0, lambda: self.status.set(f'build {S.BUILD}'))


def main():
    if not getattr(sys, 'frozen', False) and not ctypes.windll.shell32.IsUserAnAdmin():
        ctypes.windll.shell32.ShellExecuteW(None, 'runas', sys.executable, f'"{os.path.abspath(__file__)}"', S.HERE, 1); sys.exit()
    App().root.mainloop()
    try: S.sp_pad.release()
    except Exception: pass


if __name__ == '__main__':
    main()
