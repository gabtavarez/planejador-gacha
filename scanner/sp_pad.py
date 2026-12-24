"""Controle virtual de Xbox (ViGEmBus) para o scanner.
O jogo descarta tecla e clique simulados, mas aceita controle XInput. Um controle virtual
aparece pro Windows como um controle USB de verdade, então os botões chegam ao jogo."""
import ctypes, os, subprocess, sys, time

BTN = {'UP': 0x0001, 'DOWN': 0x0002, 'LEFT': 0x0004, 'RIGHT': 0x0008, 'START': 0x0010, 'BACK': 0x0020,
       'LS': 0x0040, 'RS': 0x0080, 'LB': 0x0100, 'RB': 0x0200, 'A': 0x1000, 'B': 0x2000, 'X': 0x4000, 'Y': 0x8000}
OK = 0x20000000

class XUSB_REPORT(ctypes.Structure):
    _fields_ = [('wButtons', ctypes.c_ushort), ('bLeftTrigger', ctypes.c_ubyte), ('bRightTrigger', ctypes.c_ubyte),
                ('sThumbLX', ctypes.c_short), ('sThumbLY', ctypes.c_short), ('sThumbRX', ctypes.c_short), ('sThumbRY', ctypes.c_short)]

def _res(*p):
    base = getattr(sys, '_MEIPASS', os.path.dirname(os.path.abspath(__file__)))
    for b in (os.path.join(base, 'vigem'), base):
        f = os.path.join(b, *p)
        if os.path.exists(f): return f
    return os.path.join(base, 'vigem', *p)

class Pad:
    def __init__(self):
        self.ok = False; self.err = ''
        try:
            self.dll = ctypes.WinDLL(_res('ViGEmClient.dll'))
        except OSError as e:
            self.err = f'ViGEmClient.dll não carregou ({e})'; return
        d = self.dll
        d.vigem_alloc.restype = ctypes.c_void_p
        d.vigem_connect.argtypes = (ctypes.c_void_p,); d.vigem_connect.restype = ctypes.c_uint
        d.vigem_target_x360_alloc.restype = ctypes.c_void_p
        d.vigem_target_add.argtypes = (ctypes.c_void_p, ctypes.c_void_p); d.vigem_target_add.restype = ctypes.c_uint
        d.vigem_target_remove.argtypes = (ctypes.c_void_p, ctypes.c_void_p); d.vigem_target_remove.restype = ctypes.c_uint
        d.vigem_target_x360_update.argtypes = (ctypes.c_void_p, ctypes.c_void_p, XUSB_REPORT); d.vigem_target_x360_update.restype = ctypes.c_uint
        self.cli = d.vigem_alloc()
        r = d.vigem_connect(self.cli)
        if r != OK:
            if not install_driver():
                self.err = 'driver ViGEmBus não instalado'; return
            r = d.vigem_connect(self.cli)
            if r != OK: self.err = f'ViGEmBus não respondeu (0x{r:08X}). Reinicie o PC e tente de novo.'; return
        d.vigem_target_free.argtypes = (ctypes.c_void_p,); d.vigem_target_free.restype = None
        r = 0
        for tent in range(4):            # logo depois de instalar o driver, o 1º plug às vezes falha
            self.tgt = d.vigem_target_x360_alloc()
            r = d.vigem_target_add(self.cli, self.tgt)
            if r == OK: break
            d.vigem_target_free(self.tgt); time.sleep(1.5)
        if r != OK:
            self.err = (f'não consegui plugar o controle virtual (0x{r:08X}). O driver ViGEmBus foi instalado mas o Windows '
                        'ainda não ativou ele: REINICIE o PC uma vez e abra o scanner de novo.'); return
        self.ok = True
        time.sleep(1.5)   # o Windows/jogo precisa de um instante pra ver o controle novo

    def _send(self, buttons=0, lt=0, rt=0):
        self.dll.vigem_target_x360_update(self.cli, self.tgt, XUSB_REPORT(buttons, lt, rt, 0, 0, 0, 0))

    def press(self, name, hold=0.12):
        """name: botão (LB, RB, A, RIGHT...) ou gatilho LT/RT."""
        if not self.ok: return
        if name == 'LT': self._send(lt=255)
        elif name == 'RT': self._send(rt=255)
        else: self._send(BTN[name])
        time.sleep(hold); self._send(); time.sleep(0.08)

    def close(self):
        if self.ok:
            try: self.dll.vigem_target_remove(self.cli, self.tgt)
            except Exception: pass
            self.ok = False

def driver_installed():
    try:
        out = subprocess.check_output(['reg', 'query', r'HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall', '/s', '/f', 'ViGEm Bus Driver', '/d'],
                                      text=True, stderr=subprocess.DEVNULL, creationflags=0x08000000)
        return 'vigem' in out.lower()
    except Exception:
        return False

def install_driver():
    """Instala o ViGEmBus (driver do controle virtual, usado também pelo DS4Windows e Steam). Só na 1ª vez."""
    msi = _res('ViGEmBusSetup_x64.msi')
    if not os.path.exists(msi): return False
    print('  Instalando o driver do controle virtual (ViGEmBus). É só uma vez; aceite a janela que abrir.')
    try:
        subprocess.run(['msiexec', '/i', msi, '/passive', '/norestart'], check=False, creationflags=0x08000000)
    except Exception as e:
        print('  Falhou:', e); return False
    time.sleep(2)
    return True

_PAD = [None]
def release():
    """Desconecta o controle virtual (pra não brigar com o controle de verdade do usuário)."""
    if _PAD[0] is not None:
        _PAD[0].close(); _PAD[0] = None

def get_pad():
    if _PAD[0] is None:
        p = Pad()
        if not p.ok: print('  Controle virtual indisponível:', p.err)
        _PAD[0] = p
    return _PAD[0] if _PAD[0].ok else None
