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

BG, PN, FG, AC, MU = '#16120f', '#221c17', '#f1e8da', '#d4b06a', '#9a8f80'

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
]


class App:
    def __init__(self):
        self.root = r = tk.Tk()
        r.title(f'Gacha Scanner (build {S.BUILD})'); r.configure(bg=BG); r.geometry('720x560'); r.minsize(620, 460)
        st = ttk.Style(r); st.theme_use('clam')
        st.configure('TButton', background=PN, foreground=FG, padding=8, borderwidth=0, font=('Segoe UI', 10))
        st.map('TButton', background=[('active', '#33291f'), ('disabled', '#1b1612')], foreground=[('disabled', MU)])
        st.configure('Go.TButton', background=AC, foreground='#1a140d', font=('Segoe UI', 10, 'bold'))
        st.map('Go.TButton', background=[('active', '#e6c88a'), ('disabled', '#6b5a38')])
        st.configure('TCheckbutton', background=BG, foreground=FG); st.configure('TLabel', background=BG, foreground=FG)
        st.configure('TSpinbox', fieldbackground=PN, foreground=FG)
        r = self.main = tk.Frame(self.root, bg=BG)
        self.scans = []; self.out_file = S.OUT_FILE; self.game = None
        self.busy = False; self.btns = []; self.hint = tk.StringVar(value='Passe o mouse num botão pra ver o que abrir no jogo antes.')
        top = tk.Frame(r, bg=BG); top.pack(fill='x', padx=12, pady=(12, 4))
        self.top = top
        tk.Label(r, textvariable=self.hint, bg=BG, fg=MU, wraplength=680, justify='left', font=('Segoe UI', 9)).pack(fill='x', padx=14)
        opt = tk.Frame(r, bg=BG); opt.pack(fill='x', padx=12, pady=6)
        ttk.Label(opt, text='Esperar antes de começar (s):').pack(side='left')
        cfg = self.load_cfg()
        self.delay = tk.IntVar(value=cfg.get('delay', 3)); ttk.Spinbox(opt, from_=0, to=30, width=4, textvariable=self.delay).pack(side='left', padx=6)
        ttk.Label(opt, text='Eco: nível mínimo').pack(side='left', padx=(14, 0))
        self.minlv = tk.StringVar(value=str(cfg.get('minlv', 0))); ttk.Combobox(opt, values=['0', '5', '10', '15', '20', '25'], width=3, textvariable=self.minlv, state='readonly').pack(side='left', padx=4)
        self.minlv.trace_add('write', lambda *a: self.save_cfg())
        self.mini = tk.BooleanVar(value=cfg.get('mini', False)); ttk.Checkbutton(opt, text='Minimizar durante o scan', variable=self.mini).pack(side='left', padx=12)
        self.delay.trace_add('write', lambda *a: self.save_cfg()); self.mini.trace_add('write', lambda *a: self.save_cfg())
        self.cancel = ttk.Button(opt, text='Cancelar (F10)', command=self.do_cancel, state='disabled'); self.cancel.pack(side='right')
        self.log = tk.Text(r, bg='#0f0c0a', fg=FG, insertbackground=FG, relief='flat', font=('Consolas', 10), wrap='word', height=18)
        sb = ttk.Scrollbar(r, command=self.log.yview); self.log.configure(yscrollcommand=sb.set, state='disabled')
        sb.pack(side='right', fill='y', padx=(0, 6), pady=4); self.log.pack(fill='both', expand=True, padx=(12, 0), pady=4)
        bot = tk.Frame(r, bg=BG); bot.pack(fill='x', padx=12, pady=(0, 10))
        for t, c in (('Trocar de jogo', self.back), ('Copiar último resultado', self.copy_all), ('Abrir pasta', self.open_dir), ('Verificar atualização', self.check_update)):
            ttk.Button(bot, text=t, command=c).pack(side='left', padx=3)
        self.status = tk.StringVar(); tk.Label(bot, textvariable=self.status, bg=BG, fg=MU, font=('Segoe UI', 9)).pack(side='right')
        self.say(f'Gacha Scanner, build {S.BUILD}.\nOCR do Windows: {"ok" if S.OCR else "indisponível"}.\n\n')
        r.after(100, self.pump); threading.Thread(target=self.hotkeys, daemon=True).start()
        threading.Thread(target=self.update_bg, daemon=True).start()
        S.ask_labels = self.ask_labels
        self.build_chooser()

    # ---------- escolha do jogo ----------
    def build_chooser(self):
        self.root.title(f'Gacha Scanner (build {S.BUILD})')
        self.main.pack_forget(); self.game = None; self.scans = []
        ch = self.chooser = tk.Frame(self.root, bg=BG); ch.pack(fill='both', expand=True)
        tk.Label(ch, text='Qual jogo você vai escanear?', bg=BG, fg=FG, font=('Segoe UI', 16, 'bold')).pack(pady=(60, 6))
        tk.Label(ch, text='Cada jogo tem seu próprio scanner e seu próprio arquivo de resultado.', bg=BG, fg=MU, font=('Segoe UI', 10)).pack(pady=(0, 24))
        row = tk.Frame(ch, bg=BG); row.pack()
        for nome, g in (('Silver Palace', 'sp'), ('Wuthering Waves', 'ww')):
            ttk.Button(row, text=nome, style='Go.TButton', command=lambda g=g: self.set_game(g), width=22).pack(side='left', padx=10, ipady=14)
        tk.Label(ch, text=f'build {S.BUILD}', bg=BG, fg=MU, font=('Segoe UI', 9)).pack(side='bottom', pady=10)
    def set_game(self, g):
        self.chooser.destroy(); self.game = g
        self.scans = WW_SCANS if g == 'ww' else SP_SCANS
        self.out_file = W.OUT_FILE if g == 'ww' else S.OUT_FILE
        self.root.title(f"{'Wuthering Waves' if g == 'ww' else 'Silver Palace'} Scanner (build {S.BUILD})")
        for b in self.btns: b.destroy()
        self.btns = []
        for name, vk, fn, tip in self.scans:
            b = ttk.Button(self.top, text=name, style='Go.TButton' if vk == 0x74 else 'TButton', command=lambda n=name, f=fn: self.start(n, f))
            b.pack(side='left', padx=3, fill='x', expand=True); self.btns.append(b)
            b.bind('<Enter>', lambda e, t=tip: self.hint.set(t)); b.bind('<Leave>', lambda e: self.hint.set(''))
        self.hint.set('Passe o mouse num botão pra ver o que abrir no jogo antes.')
        self.say('Escolha um scan. Você também pode usar as teclas F com o jogo na frente; F10 cancela.\n\n')
        self.main.pack(fill='both', expand=True)
    def back(self):
        if self.busy: return
        self.build_chooser()

    # ---------- configurações lembradas entre aberturas ----------
    CFG = os.path.join(S.HERE, 'sp_gui_cfg.json')
    def load_cfg(self):
        try: return json.load(open(self.CFG, encoding='utf-8'))
        except Exception: return {}
    def save_cfg(self):
        try:
            d = int(self.delay.get())
        except Exception: return
        try: json.dump({'delay': d, 'mini': bool(self.mini.get()), 'minlv': int(self.minlv.get() or 0)}, open(self.CFG, 'w', encoding='utf-8'))
        except Exception: pass

    # ---------- log ----------
    def say(self, s):
        self.log.configure(state='normal'); self.log.insert('end', s); self.log.see('end'); self.log.configure(state='disabled')
    def pump(self):
        try:
            while True: self.say(LOGQ.get_nowait())
        except queue.Empty: pass
        self.root.after(100, self.pump)

    # ---------- scans ----------
    def set_busy(self, on):
        self.busy = on
        for b in self.btns: b.configure(state='disabled' if on else 'normal')
        self.cancel.configure(state='normal' if on else 'disabled')
    def start(self, name, fn):
        if self.busy: return
        self.set_busy(True); S.CANCEL[0] = False
        threading.Thread(target=self.work, args=(name, fn), daemon=True).start()
    def work(self, name, fn):
        try:
            d = max(0, int(self.delay.get()))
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
            i = [0]; info = tk.Label(w, fg=FG, bg=BG, font=('Segoe UI', 11)); info.pack(pady=(10, 4))
            pic = tk.Label(w, bg=BG); pic.pack(); grid = tk.Frame(w, bg=BG); grid.pack(padx=10, pady=10)
            def show():
                if i[0] >= len(items): w.destroy(); return
                im, lv = items[i[0]]
                ph = ImageTk.PhotoImage(im.resize((150, int(150 * im.height / max(1, im.width))))); pic.configure(image=ph); pic.image = ph
                info.configure(text=f'Retrato {i[0] + 1} de {len(items)} (Nv. {lv}). Clique no nome. Só é pedido uma vez.')
            def pick(n): res[i[0]] = n; i[0] += 1; show()
            for k, n in enumerate(sorted(names) + ['Pular']):
                tk.Button(grid, text=n, width=16, command=lambda n=n: pick(None if n == 'Pular' else n), bg=PN, fg=FG,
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
