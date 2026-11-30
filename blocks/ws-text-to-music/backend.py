# ── EsaSim block ──────────────────────────────────────────────────────
# Text to music (ws-text-to-music) · version 50 · worker block, Python: def run(ctx)
# Compose N seeded music takes from one prompt with open Hugging Face models, small to large: MusicGen (300M–3.3B), Stable Audio Open, ACE-Step 1.5 XL and MiniMax Music 3 (songs with lyrics), on an NVID
# Workspace: Gianluca De Novi's workspace · Author: Gianluca De Novi
# Saved: 2026-11-30
#
# Inputs   ctx.inputs["id"] is a list of files: .path .name .size .read_text() .read_json()
#   (none)
# Outputs  ctx.output("id", "name.ext") is the path to write; ctx.write_json / ctx.write_text
#   music       Files (wav)               Music (WAV) · music_01_<model>_seed<n>.wav … one per variation, 16-bit PCM
#   mp3         Files (mp3)               MP3 copies
#   table       Table (csv)               Takes · music.csv: take, file, mp3, model, repo, parameters, seed, seconds, rate, channels, steps, guidance, bpm, key, lyrics, made_in_s, device, quantization, prompt
#   metadata    Files (json)              Manifest · generation.json: model, licence, settings, seeds, quantization, runtime versions
#   telemetry   Live telemetry            ctx.telemetry("channel", data) while it runs
# Settings ctx.params["key"]
#   prompt      textarea  Music description = "Epic cinematic orchestral soundtrack, soaring strings and French horns, steady…
#   model       select    Model = "MusicGen Small \u00b7 300M \u00b7 mono \u00b7 fast, CPU OK" of MusicGen Small · 300M · mon…
#   model_id    text      Other model = ""
#   custom_family select    Other model's family = "MusicGen" of MusicGen | MusicGen Melody | Stable Audio | ACE-Step 1.5 | Min…
#   count       number    Variations = 4
#   seconds     number    Length of the soundtrack (seconds) = 15
#   seed        number    First seed (0 = random) = 1
#   bpm         number    Tempo (BPM, 0 = free) = 0
#   key         select    Key = "Auto" of Auto | C major | G major | D major | A major | E major | F major | B♭ major | E♭ ma…
#   lyrics      textarea  Lyrics (ACE-Step, MiniMax Music 3) = ""
#   language    select    Vocal language (ACE-Step) = "en" of en | it | fr | es | de | pt | ja | zh | ko | ru
#   steps       number    Steps (0 = model's own) = 0
#   guidance    number    Guidance (0 = model's own) = 0
#   negative    text      Negative prompt (Stable Audio) = "low quality, distorted, noise"
#   device      select    Run on = "Auto (GPU if present)" of Auto (GPU if present) | NVIDIA GPU | CPU
#   quant       select    Quantization = "None (full precision)" of None (full precision) | 8-bit (about half the memory) | 4…
#   stream_live bool      Send each take live as it is made = true
#   token       secret    Hugging Face token = (environment variable ESASIM_SECRET_TOKEN)
# Runs on  Any worker, NVIDIA GPU. Return a dict to fill the "result" output.
# Packages torch[cuda], numpy, soundfile>=0.12, psutil (installed by the worker with pip when missing)
# EsaSim rewrites these lines from the block's definition each time it is saved: change the definition, not them.
# ── end of EsaSim block header ────────────────────────────────────────

"""Text to music: open Hugging Face music models, from small to large, turn one prompt into N seeded takes.

  MusicGen Small / Medium / Large (mono, 32 kHz), MusicGen Stereo Small / Medium / Large, MusicGen Melody
      transformers  ·  up to 30 s  ·  CC-BY-NC-4.0 (non-commercial)
  Stable Audio Open 1.0 (stereo, 44.1 kHz)
      diffusers StableAudioPipeline  ·  up to 47 s  ·  gated, Stability AI Community License
  ACE-Step 1.5 XL Turbo / XL SFT (stereo, 48 kHz, songs with lyrics)
      diffusers AceStepPipeline  ·  10 s to 10 min  ·  MIT

Why a child process and its own package folder: the workers' Python is shared by every block, and the audio blocks of
Text to Sound and Text to Speech pin transformers 4.47.1 (AudioLDM breaks on transformers 5). ACE-Step 1.5 needs
diffusers >= 0.39 and transformers 5. So diffusers / transformers / accelerate for this block are installed once into
<EsaSim data>/cache/text-to-music-runtime/site-<hash> with `pip install --target`, and the models run in a child
Python whose PYTHONPATH puts that folder first. torch, numpy, soundfile and psutil come from the worker's own Python.
Nothing in the shared environment is changed.
"""
import base64
import csv
import hashlib
import json
import os
import random
import re
import shutil
import subprocess
import sys
import threading
import time

# label -> (repo, family, parameters, channels, max seconds, sample rate, GPU memory to hold it whole in GB, licence)
MODELS = {
    "MusicGen Small · 300M · mono · fast, CPU OK": ("facebook/musicgen-small", "musicgen", "300M", 1, 30, 32000, 3, "CC-BY-NC-4.0"),
    "MusicGen Stereo Small · 300M · stereo · CPU OK": ("facebook/musicgen-stereo-small", "musicgen", "300M", 2, 30, 32000, 3, "CC-BY-NC-4.0"),
    "MusicGen Medium · 1.5B · mono": ("facebook/musicgen-medium", "musicgen", "1.5B", 1, 30, 32000, 6, "CC-BY-NC-4.0"),
    "MusicGen Stereo Medium · 1.5B · stereo": ("facebook/musicgen-stereo-medium", "musicgen", "1.5B", 2, 30, 32000, 6, "CC-BY-NC-4.0"),
    "MusicGen Melody · 1.5B · mono": ("facebook/musicgen-melody", "melody", "1.5B", 1, 30, 32000, 6, "CC-BY-NC-4.0"),
    "MusicGen Large · 3.3B · mono (GPU 10 GB)": ("facebook/musicgen-large", "musicgen", "3.3B", 1, 30, 32000, 10, "CC-BY-NC-4.0"),
    "MusicGen Stereo Large · 3.3B · stereo (GPU 10 GB)": ("facebook/musicgen-stereo-large", "musicgen", "3.3B", 2, 30, 32000, 10, "CC-BY-NC-4.0"),
    "Stable Audio Open 1.0 · 1.1B · stereo 44 kHz, 47 s (token)": ("stabilityai/stable-audio-open-1.0", "stable", "1.1B", 2, 47, 44100, 8, "Stability AI Community License"),
    "ACE-Step 1.5 XL Turbo · 4B · songs with lyrics, 8 steps (GPU)": ("ACE-Step/acestep-v15-xl-turbo-diffusers", "acestep", "4B", 2, 600, 48000, 20, "MIT"),
    "ACE-Step 1.5 XL SFT · 4B · best quality, 50 steps (GPU)": ("ACE-Step/acestep-v15-xl-sft-diffusers", "acestep", "4B", 2, 600, 48000, 20, "MIT"),
    "MiniMax Music 3 · 11B · songs with lyrics, 5 min (GPU 24 GB)": ("MiniMaxAI/MiniMax-Music3", "minimax", "11B", 2, 300, 44100, 26, "MiniMax-Music3 Community License"),
}
OTHER = "Other Hugging Face model (below)"
FAMILY_OF_CUSTOM = {"MusicGen": "musicgen", "MusicGen Melody": "melody", "Stable Audio": "stable", "ACE-Step 1.5": "acestep",
                    "MiniMax Music 3": "minimax"}
MAX_SECONDS = {"musicgen": 30, "melody": 30, "stable": 47, "acestep": 600, "minimax": 300}
SONG_FAMILIES = ("acestep", "minimax")          # sing the lyrics; at least 10 s

# ---- the isolated runtime (installed once per worker into the EsaSim data folder)
RUNTIME_VERSION = "ttm-1"
REQS = ["diffusers>=0.39", "transformers>=5.5,<6", "huggingface_hub", "tokenizers", "safetensors>=0.4.3",
        "sentencepiece", "protobuf", "regex", "pyyaml", "tqdm", "packaging", "filelock", "requests"]
REQS_NODEPS = ["accelerate>=1.2"]          # its only heavy dependency is torch, which the worker already has
# MiniMax Music 3 joined diffusers main in "Add MiniMax Music 3 (#14456)". If the diffusers release installed above does
# not have it yet, a second runtime gets diffusers from that commit (a GitHub zip: the worker needs no git).
MINIMAX_DIFFUSERS = "diffusers @ https://github.com/huggingface/diffusers/archive/2da7040be1a2e5f2fcbc8b985083342a308f5a86.zip"
HAS_MINIMAX = ("import diffusers.modular_pipelines as m\n"
               "print('yes' if any('music3' in n.lower() for n in dir(m)) else 'no')\n")
VERIFY = (
    "import json, torch, diffusers, transformers, accelerate\n"
    "from diffusers import AceStepPipeline, StableAudioPipeline\n"
    "from transformers import AutoProcessor, MusicgenForConditionalGeneration, MusicgenMelodyForConditionalGeneration\n"
    "print(json.dumps({'torch': torch.__version__, 'diffusers': diffusers.__version__, "
    "'transformers': transformers.__version__, 'accelerate': accelerate.__version__, 'file': diffusers.__file__}))\n"
)


def data_dir(sub):
    base = os.environ.get("ESASIM_DATA_DIR")
    if not base:
        here = os.path.abspath(os.getcwd())
        jobs = os.path.dirname(os.path.dirname(here))
        base = os.path.dirname(jobs) if os.path.basename(jobs) == "jobs" else here
    if "onedrive" in base.lower():          # OneDrive placeholders cannot be read by a service account
        base = os.path.join(os.path.expanduser("~"), ".cache", "esasim")
    d = os.path.join(base, "cache", sub)
    os.makedirs(d, exist_ok=True)
    return d


def time_left(ctx):
    """Seconds before the run's Stop after ends it, or None when the worker does not say."""
    try:
        return float(ctx.time_left()) if hasattr(ctx, "time_left") else None
    except Exception:
        return None


def quiet_stretches(path, min_len=1.5, db=-50.0):
    """(start, end) in seconds of stretches at least min_len long whose level stays below db dBFS."""
    import numpy as np
    import soundfile as sf
    audio, sr = sf.read(path, dtype="float32", always_2d=True)
    mono = np.abs(audio).max(axis=1)
    win = max(1, int(sr * 0.05))
    n = len(mono) // win
    if n == 0:
        return []
    level = 20 * np.log10(np.sqrt((mono[:n * win].reshape(n, win) ** 2).mean(axis=1)) + 1e-9)
    out, start = [], None
    for i, q in enumerate(level < db):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if (i - start) * win / sr >= min_len:
                out.append((start * win / sr, i * win / sr))
            start = None
    if start is not None and (n - start) * win / sr >= min_len:
        out.append((start * win / sr, n * win / sr))
    return out


def hm(sec):
    sec = max(0, int(sec))
    return "%d h %02d min" % (sec // 3600, sec % 3600 // 60) if sec >= 3600 else "%d min" % max(1, round(sec / 60.0))


CPU_MINIMAX_S_PER_S = 200.0     # measured on Server2 PC (8 threads, AVX2, 8-bit): 2,014 s for a 10 s take


def child_path(site):
    """PYTHONPATH for the child: the runtime folder first, then every folder this block's own Python sees (EsaSim adds
    the folders of the block's packages to sys.path, not to PYTHONPATH: torch, soundfile and psutil are found there)."""
    seen, out = set(), []
    for d in [site] + [x for x in sys.path if x] + os.environ.get("PYTHONPATH", "").split(os.pathsep):
        d = os.path.abspath(d) if d else ""
        if d and d not in seen and os.path.isdir(d):
            seen.add(d)
            out.append(d)
    return os.pathsep.join(out)


def pip_install(ctx, args, status):
    cmd = [sys.executable, "-m", "pip", "install", "--upgrade", "--disable-pip-version-check", "--no-input",
           "--prefer-binary"] + args
    ctx.log("pip " + " ".join(args[:3]) + " …")
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8",
                            errors="replace")
    tail = []
    for line in proc.stdout:
        line = line.rstrip()
        tail = (tail + [line])[-40:]
        if line.startswith(("Collecting", "Successfully", "ERROR", "Downloading")) and "metadata" not in line:
            ctx.log("  " + line[:200])
            if line.startswith("Collecting"):
                status("installing", "Installing the music runtime: " + line[len("Collecting "):][:80], None)
    if proc.wait() != 0:
        raise RuntimeError("pip could not install the music runtime:\n" + "\n".join(tail[-15:]))


def has_minimax(site):
    e = os.environ.copy()
    e["PYTHONPATH"] = child_path(site)
    e["PYTHONNOUSERSITE"] = "1"
    try:
        r = subprocess.run([sys.executable, "-c", HAS_MINIMAX], env=e, capture_output=True, text=True,
                           encoding="utf-8", errors="replace", timeout=600)
        return r.returncode == 0 and r.stdout.strip().endswith("yes")
    except Exception:
        return False


def ensure_torchao(ctx, status, site):
    """torchao (weight-only quantization) in a folder of its own, installed the first time a run asks for quantization."""
    try:
        from importlib.metadata import version
        tv = version("torch")
    except Exception:
        tv = "unknown"
    folder = os.path.join(data_dir("text-to-music-runtime"), "torchao-" + re.sub(r"[^0-9a-z.]+", "-", tv.lower()))
    marker = os.path.join(folder, ".ready")
    if os.path.exists(marker):
        return folder
    shutil.rmtree(folder, ignore_errors=True)
    os.makedirs(folder, exist_ok=True)
    status("installing", "Installing torchao for quantization (once per worker)…", None)
    try:
        pip_install(ctx, ["--target", folder, "--no-deps", "torchao"], status)
        e = os.environ.copy()
        e["PYTHONPATH"] = folder + os.pathsep + child_path(site)
        e["PYTHONNOUSERSITE"] = "1"
        r = subprocess.run([sys.executable, "-c", "import torchao; from torchao.quantization import quantize_; "
                            "print(torchao.__version__)"], env=e, capture_output=True, text=True, encoding="utf-8",
                           errors="replace", timeout=600)
        if r.returncode != 0:
            raise RuntimeError((r.stderr or r.stdout).strip().splitlines()[-1][:300])
        with open(marker, "w", encoding="utf-8") as fh:
            fh.write(r.stdout.strip())
        ctx.log("torchao %s ready for quantization (torch %s)." % (r.stdout.strip(), tv))
        return folder
    except Exception as exc:
        shutil.rmtree(folder, ignore_errors=True)
        ctx.log("Quantization is not available on this worker (%s): the model loads in full precision." % str(exc)[:300])
        return None


def ensure_bnb(ctx, status, site):
    """bitsandbytes (NF4 4-bit weights that can move between RAM and GPU) in a folder of its own, installed once."""
    try:
        from importlib.metadata import version
        tv = version("torch")
    except Exception:
        tv = "unknown"
    folder = os.path.join(data_dir("text-to-music-runtime"), "bnb-" + re.sub(r"[^0-9a-z.]+", "-", tv.lower()))
    marker = os.path.join(folder, ".ready")
    if os.path.exists(marker):
        return folder
    shutil.rmtree(folder, ignore_errors=True)
    os.makedirs(folder, exist_ok=True)
    status("installing", "Installing bitsandbytes for 4-bit on the GPU (once per worker)…", None)
    try:
        pip_install(ctx, ["--target", folder, "--no-deps", "bitsandbytes>=0.45"], status)
        e = os.environ.copy()
        e["PYTHONPATH"] = folder + os.pathsep + child_path(site)
        e["PYTHONNOUSERSITE"] = "1"
        r = subprocess.run([sys.executable, "-c", "import bitsandbytes as b; from bitsandbytes.nn import Linear4bit, Params4bit; "
                            "print(b.__version__)"], env=e, capture_output=True, text=True, encoding="utf-8",
                           errors="replace", timeout=600)
        if r.returncode != 0:
            raise RuntimeError((r.stderr or r.stdout).strip().splitlines()[-1][:300])
        ver = r.stdout.strip().splitlines()[-1] if r.stdout.strip() else "?"
        with open(marker, "w", encoding="utf-8") as fh:
            fh.write(ver)
        ctx.log("bitsandbytes %s ready for 4-bit (NF4) on the GPU." % ver)
        return folder
    except Exception as exc:
        shutil.rmtree(folder, ignore_errors=True)
        ctx.log("bitsandbytes is not available on this worker (%s): 4-bit uses torchao." % str(exc)[:300])
        return None


def ensure_runtime(ctx, status, reqs=None):
    """diffusers / transformers 5 / accelerate in a folder of their own; returns (folder, versions)."""
    import numpy
    reqs = reqs or REQS
    tag = hashlib.sha1(json.dumps([RUNTIME_VERSION, reqs, REQS_NODEPS, sys.version.split()[0],
                                   numpy.__version__]).encode()).hexdigest()[:10]
    root = data_dir("text-to-music-runtime")
    site = os.path.join(root, "site-" + tag)
    marker = os.path.join(site, ".ready.json")

    def env():
        e = os.environ.copy()
        e["PYTHONPATH"] = child_path(site)
        e["PYTHONNOUSERSITE"] = "1"
        return e

    def verify():
        r = subprocess.run([sys.executable, "-c", VERIFY], env=env(), capture_output=True, text=True,
                           encoding="utf-8", errors="replace", timeout=900)
        if r.returncode != 0:
            raise RuntimeError("The music runtime does not import:\n" + (r.stderr or r.stdout)[-1500:])
        return json.loads(r.stdout.strip().splitlines()[-1])

    if os.path.exists(marker):
        with open(marker, encoding="utf-8") as fh:
            return site, json.load(fh)

    lock = site + ".lock"
    t0 = time.monotonic()
    while True:
        try:
            os.close(os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY))
            break
        except FileExistsError:
            try:
                if time.time() - os.path.getmtime(lock) > 1800:      # a stale lock left by a stopped run
                    os.remove(lock)
                    continue
            except OSError:
                continue
            if time.monotonic() - t0 > 2400:
                raise RuntimeError("Another run has been installing the music runtime for 40 minutes: try again later.")
            status("installing", "Another run on this worker is installing the music runtime: waiting…", None)
            time.sleep(5)
    try:
        if os.path.exists(marker):
            with open(marker, encoding="utf-8") as fh:
                return site, json.load(fh)
        shutil.rmtree(site, ignore_errors=True)
        os.makedirs(site, exist_ok=True)
        status("installing", "First run on this worker: installing diffusers and transformers 5 into a folder of "
                             "their own (a few minutes, once)…", 3)
        # numpy pinned to the worker's own version so torch and soundfile see the same numpy
        pip_install(ctx, ["--target", site] + reqs + ["numpy==" + numpy.__version__], status)
        pip_install(ctx, ["--target", site, "--no-deps"] + REQS_NODEPS, status)
        for name in os.listdir(site):          # never shadow the worker's own torch / CUDA libraries
            if re.match(r"^(torch|torchgen|functorch|triton|nvidia)([-_.].*)?$", name, re.I):
                shutil.rmtree(os.path.join(site, name), ignore_errors=True)
        versions = verify()
        with open(marker, "w", encoding="utf-8") as fh:
            json.dump(versions, fh)
        ctx.log("Music runtime ready: diffusers %s, transformers %s, torch %s" % (
            versions["diffusers"], versions["transformers"], versions["torch"]))
        return site, versions
    except Exception:
        shutil.rmtree(site, ignore_errors=True)
        raise
    finally:
        try:
            os.remove(lock)
        except OSError:
            pass


# ------------------------------------------------------------------------------------------------ the child process
CHILD = r'''
import inspect, json, os, shutil, subprocess, sys, threading, time, traceback

CU_ERRORS = {100: "no CUDA device visible to this process", 35: "NVIDIA driver too old for this CUDA",
             999: "unknown driver error (often a GPU in a bad state, or not reachable from a Windows service)",
             3: "driver not initialised", 101: "invalid device", 304: "the OS refused the call (permissions)",
             46: "GPU busy or exclusive to another process"}

def gpu_diagnosis():
    """Why PyTorch sees no GPU: the CUDA driver's own answer, nvidia-smi and the environment."""
    out, cause = [], ""
    cvd = os.environ.get("CUDA_VISIBLE_DEVICES")
    out.append("CUDA_VISIBLE_DEVICES=%r" % cvd)
    if cvd is not None and cvd.strip() in ("", "-1", "NoDevFiles"):
        cause = "CUDA_VISIBLE_DEVICES=%r hides the GPU from this process" % cvd
    try:
        import ctypes
        lib = ctypes.WinDLL("nvcuda.dll") if os.name == "nt" else ctypes.CDLL("libcuda.so.1")
        ver = ctypes.c_int(0)
        lib.cuDriverGetVersion(ctypes.byref(ver))
        rc = int(lib.cuInit(0))
        n = ctypes.c_int(-1)
        if rc == 0:
            lib.cuDeviceGetCount(ctypes.byref(n))
        out.append("CUDA driver: supports CUDA %d.%d, cuInit -> %d%s, devices %s" % (
            ver.value // 1000, (ver.value % 1000) // 10, rc, " (%s)" % CU_ERRORS[rc] if rc in CU_ERRORS else "",
            n.value if rc == 0 else "-"))
        if rc and not cause:
            cause = "the NVIDIA driver answers cuInit with error %d (%s)" % (rc, CU_ERRORS.get(rc, "see CUDA error codes"))
    except Exception as exc:
        out.append("CUDA driver library not loadable: %s" % str(exc)[:200])
        cause = cause or "the NVIDIA driver library (nvcuda) cannot be loaded by this process"
    smi = shutil.which("nvidia-smi") or (r"C:\Windows\System32\nvidia-smi.exe" if os.name == "nt" else "nvidia-smi")
    try:
        r = subprocess.run([smi, "--query-gpu=name,driver_version,driver_model.current,compute_mode,pstate,memory.used",
                            "--format=csv,noheader"], capture_output=True, text=True, timeout=30)
        out.append("nvidia-smi: " + ((r.stdout or "").strip() or (r.stderr or "").strip() or "no output")[:400])
    except Exception as exc:
        out.append("nvidia-smi not runnable: %s" % str(exc)[:200])
    return out, cause or "PyTorch's CUDA runtime cannot use the GPU"

def emit(ev, **kw):
    kw["ev"] = ev
    sys.stdout.write(json.dumps(kw) + "\n")
    sys.stdout.flush()

def watchdog(ppid):
    try:
        import psutil
    except Exception:
        return
    while True:
        time.sleep(5)
        if not psutil.pid_exists(ppid):
            os._exit(3)

def is_oom(exc):
    return "out of memory" in str(exc).lower() or type(exc).__name__ == "OutOfMemoryError"

Q_FACTOR = {0: 1.0, 8: 0.55, 4: 0.35}       # memory of the quantized model compared with 16-bit
MINIMAX_END_TOKEN = 151670                  # <|audio_end|> of MiniMax Music 3 (diffusers minimax_music3/encoders.py)

def instrumental_sections(seconds):
    """An instrumental song structure for MiniMax Music 3, about 20 s a section (one bare [Instrumental] ran ~22 s)."""
    n = max(2, -(-int(float(seconds)) // 12)) + 1     # a bit more song than asked: the length cuts it, not silence
    middle = ["[Instrumental]", "[Solo]", "[Instrumental]", "[Bridge]"]
    tags = ["[Intro]"] + [middle[i % len(middle)] for i in range(n - 2)] + ["[Outro]"]
    return "\n".join(tags)
Q_SKIP = ("vae", "vocoder", "audio_encoder", "audio_token", "tokenizer", "scheduler", "feature_extractor")

def nf4_module(torch, module, dev):
    """Replace the Linear layers of a module by bitsandbytes Linear4bit (NF4). Each layer is quantized on the GPU, one
    at a time, and goes back where the module was (the computer's memory when the model is offloaded)."""
    import gc
    import bitsandbytes as bnb
    try:
        home = next(module.parameters()).device
    except StopIteration:
        return 0
    count = 0
    for parent in list(module.modules()):
        for cname, child in list(parent.named_children()):
            if type(child) is not torch.nn.Linear or child.in_features % 64 or child.out_features < 64:
                continue
            new = bnb.nn.Linear4bit(child.in_features, child.out_features, bias=child.bias is not None,
                                    compute_dtype=torch.bfloat16, quant_type="nf4", device="meta")
            new.weight = bnb.nn.Params4bit(child.weight.data.to(torch.bfloat16).cpu(), requires_grad=False, quant_type="nf4")
            if child.bias is not None:
                new.bias = torch.nn.Parameter(child.bias.data.to(torch.bfloat16).cpu(), requires_grad=False)
            new = new.to(dev)               # quantizes to NF4 on the GPU
            if str(home) != str(torch.device(dev)) and home.type != "meta":
                new = new.to(home)
            setattr(parent, cname, new)
            del child
            count += 1
            if count % 40 == 0:
                gc.collect()
                torch.cuda.empty_cache()
    gc.collect()
    torch.cuda.empty_cache()
    return count


def quantize_modules(torch, named, bits, dev):
    """Weight-only quantization (torchao) of the large parts of a model: their Linear layers keep 8- or 4-bit weights.
    Audio decoders (VAE, vocoder, codec) stay in full precision. 4-bit falls back to 8-bit where it is not available.
    Returns the bits used (0: none)."""
    if not bits:
        return 0
    try:
        from torchao.quantization import quantize_
    except Exception as exc:
        emit("log", text="Quantization skipped: torchao is not available (%s)." % str(exc)[:160])
        return 0

    def config(b, on_cpu):
        try:
            from torchao.quantization import Int8WeightOnlyConfig, Int4WeightOnlyConfig
            if b == 8:
                return Int8WeightOnlyConfig()
            if on_cpu:
                from torchao.dtypes import Int4CPULayout
                return Int4WeightOnlyConfig(group_size=128, layout=Int4CPULayout())
            try:                       # tinygemm format: CUDA, bfloat16, no extra package (the default 'plain' needs mslk)
                return Int4WeightOnlyConfig(group_size=128, int4_packing_format="tile_packed_to_4d")
            except TypeError:
                return Int4WeightOnlyConfig(group_size=128)
        except ImportError:
            from torchao.quantization import int8_weight_only, int4_weight_only
            return int8_weight_only() if b == 8 else int4_weight_only(group_size=128)

    used, done, before, after, nf4 = bits, [], 0, 0, [False]
    for name, m in named:
        if m is None or not isinstance(m, torch.nn.Module) or any(s in name.lower() for s in Q_SKIP):
            continue
        n = sum(p.numel() for p in m.parameters())
        if n < 50e6:
            continue
        size0 = sum(p.numel() * p.element_size() for p in m.parameters())
        on_cpu = dev != "cuda"
        if used == 4 and not on_cpu and os.environ.get("TTM_BNB") == "1":
            try:                            # bitsandbytes NF4: weights that can move between RAM and GPU (offloading)
                k = nf4_module(torch, m, dev)
            except Exception as exc:
                raise RuntimeError("4-bit (bitsandbytes NF4) failed on this GPU: %s. Choose Quantization: 8-bit."
                                   % str(exc).splitlines()[0][:200]) from None
            before += size0
            after += n * 0.5 + n * 0.03
            done.append("%s %.1fB" % (name, n / 1e9))
            nf4[0] = True
            continue
        if used == 4 and not on_cpu:
            m.to(dev)                       # 4-bit GPU kernels pack the weights on the GPU
        try:
            quantize_(m, config(used, on_cpu))
        except Exception as exc:
            if used != 4:
                raise
            emit("log", text="4-bit is not available here (%s): using 8-bit." % str(exc).splitlines()[0][:160])
            used = 8
            m.to("cpu")
            quantize_(m, config(8, True))
        before += size0
        after += n * (1.0 if used == 8 else 0.5) + n * 0.02     # packed weights plus scales and the unquantized rest
        done.append("%s %.1fB" % (name, n / 1e9))
    if done:
        emit("log", text="Quantized to %d-bit weights%s: %s (about %.1f GB instead of %.1f GB)." % (
            used, " (NF4, bitsandbytes)" if nf4[0] else "", ", ".join(done), after / 2 ** 30, before / 2 ** 30))
    else:
        emit("log", text="Quantization: no part of this model was large enough to quantize.")
    return used

def cpu_has_bf16(torch):
    """True when the processor computes bfloat16 natively (AVX512-BF16 or AMX). Elsewhere PyTorch emulates it, far slower
    than float32 (on Server2's AVX2 CPU: about 127 s per MiniMax flow step in bfloat16)."""
    for name in ("_is_amx_tile_supported", "_is_avx512_bf16_supported"):
        f = getattr(getattr(torch, "cpu", None), name, None)
        try:
            if f and f():
                return True
        except Exception:
            pass
    return False

def components_of(pipe):
    comps = getattr(pipe, "components", None)
    if isinstance(comps, dict):
        return list(comps.items())
    names = ("language_model", "transformer", "text_encoder", "condition_encoder", "rvq_depth_decoder", "local_model")
    return [(n, getattr(pipe, n, None)) for n in names]

def main():
    job = json.load(open(sys.argv[1], encoding="utf-8"))
    threading.Thread(target=watchdog, args=(job["parent_pid"],), daemon=True).start()
    import warnings
    warnings.filterwarnings("ignore")
    import numpy as np
    import soundfile as sf
    import torch

    fam, repo, want = job["family"], job["repo"], job["device"]
    token = os.environ.get("HF_TOKEN") or None

    # ---- where it runs
    if torch.cuda.is_available() and not want.startswith("CPU"):
        device = "cuda"
        where = torch.cuda.get_device_name(0)
        vram = torch.cuda.get_device_properties(0).total_memory / 2 ** 30
    else:
        why = ""
        try:
            torch.cuda.init()
        except Exception as exc:
            why = str(exc).splitlines()[0][:200]
        emit("log", text="GPU check: torch CUDA build %s, devices seen %d%s" % (
            torch.version.cuda, torch.cuda.device_count(), (", " + why) if why else ""))
        if want.startswith("NVIDIA"):
            lines, cause = gpu_diagnosis()
            for line in lines:
                emit("log", text="GPU diagnosis: " + line)
            host = os.environ.get("COMPUTERNAME") or "this worker"
            head = "Run on: NVIDIA GPU was asked"
            tail = (" Start the run on a worker whose GPU works (choose the worker in the run panel), fix the GPU "
                    "driver on %s, or set Run on to Auto or CPU (slower)." % host)
            raise RuntimeError("%s, but on %s PyTorch cannot use the GPU: %s.%s" % (head, host, cause, tail))
        device, vram = "cpu", 0.0
    if device == "cpu":
        threads = max(1, min(8, (os.cpu_count() or 4) // 2))   # leave cores free for the EsaSim worker itself
        torch.set_num_threads(threads)
        try:
            import psutil
            psutil.Process().nice(psutil.BELOW_NORMAL_PRIORITY_CLASS if os.name == "nt" else 10)
        except Exception:
            pass
        where = "CPU (%d threads)" % threads
        if fam == "minimax":
            emit("log", text="Running MiniMax Music 3 (11B) on the CPU: it works but is slow. Memory: about 13 GB with "
                             "8-bit quantization, 22 GB in bfloat16 (CPUs with native bfloat16), 44 GB in float32; "
                             "loading briefly needs the unquantized size.")
        elif fam in ("acestep", "stable") or job["params_b"] in ("1.5B", "3.3B"):
            emit("log", text="Running %s on the CPU: this works but is slow (minutes per take)." % repo)
    emit("device", device=device, where=where, vram_gb=round(vram, 1))
    if device == "cuda":
        try:
            free_b, total_b = torch.cuda.mem_get_info()
            emit("log", text="GPU memory free at the start: %.1f of %.1f GB%s." % (free_b / 1e9, total_b / 1e9,
                 " (other programs are using the rest)" if free_b < 0.85 * total_b else ""))
        except Exception:
            pass

    state = {"take": 0, "steps": 1}
    def step_cb(step, total=None):
        emit("step", take=state["take"], step=int(step) + 1, steps=int(total or state["steps"]))

    # ---- load
    def load(dev, offload):
        if fam in ("musicgen", "melody"):
            from transformers import AutoProcessor, LogitsProcessor, LogitsProcessorList
            if fam == "melody":
                from transformers import MusicgenMelodyForConditionalGeneration as Cls
            else:
                from transformers import MusicgenForConditionalGeneration as Cls
            dtype = torch.float16 if dev == "cuda" else torch.float32
            proc = AutoProcessor.from_pretrained(repo, token=token)
            try:
                model = Cls.from_pretrained(repo, dtype=dtype, token=token)
            except TypeError:
                model = Cls.from_pretrained(repo, torch_dtype=dtype, token=token)
            if job.get("quant"):
                state["quant_used"] = quantize_modules(torch, [("text_encoder", getattr(model, "text_encoder", None)),
                                                               ("decoder", getattr(model, "decoder", None))], job["quant"], dev)
            model = model.to(dev).eval()
            enc = model.config.audio_encoder
            rate, fps = int(enc.sampling_rate), float(getattr(enc, "frame_rate", 50) or 50)

            class Counter(LogitsProcessor):
                def __init__(self):
                    self.n = 0
                def __call__(self, input_ids, scores):
                    self.n += 1
                    if self.n % 25 == 0 or self.n == state["steps"]:
                        step_cb(self.n - 1)
                    return scores

            def gen(prompt, seconds, seed, steps, guidance):
                tokens = max(8, int(round(seconds * fps)))
                state["steps"] = tokens
                inputs = proc(text=[prompt], padding=True, return_tensors="pt").to(dev)
                torch.manual_seed(seed)
                if dev == "cuda":
                    torch.cuda.manual_seed_all(seed)
                with torch.inference_mode():
                    out = model.generate(**inputs, do_sample=True, guidance_scale=guidance, max_new_tokens=tokens,
                                         logits_processor=LogitsProcessorList([Counter()]))
                return out[0].float().cpu().numpy(), rate
            return gen, rate

        if fam == "minimax":
            from diffusers import ModularPipeline
            if dev != "cpu" and job.get("quant") == 4 and vram < 40 * Q_FACTOR[4] and os.environ.get("TTM_BNB") != "1":
                emit("log", text="4-bit is not available here (on a %.0f GB GPU the model is offloaded, and 4-bit weights "
                                  "cannot move between the computer's memory and the GPU): using 8-bit." % vram)
                job["quant"] = 8
            qf = Q_FACTOR[job.get("quant") or 0]
            if dev == "cpu":               # float32 (~44 GB, ~13 GB at 8-bit) unless the CPU has native bfloat16 (~22 GB)
                cpu_dtype = state.get("cpu_dtype") or (torch.bfloat16 if cpu_has_bf16(torch) else torch.float32)
                if cpu_dtype == torch.float32 and not job.get("quant"):
                    emit("log", text="This CPU has no native bfloat16, so MiniMax runs in float32: about 44 GB of memory. "
                                     "Choose Quantization: 8-bit to need about 13 GB.")
                pipe = ModularPipeline.from_pretrained(repo)
                pipe.load_components(dtype=cpu_dtype)
                if job.get("quant"):
                    state["quant_used"] = quantize_modules(torch, components_of(pipe), job["quant"], "cpu")
                pipe.to("cpu")
                mode = "on the CPU in %s" % str(cpu_dtype).replace("torch.", "")
            elif vram >= 40 * qf:          # holds the whole 11B model (about 40 GB in 16-bit, less when quantized)
                pipe = ModularPipeline.from_pretrained(repo)
                pipe.load_components(dtype=torch.bfloat16)
                if job.get("quant"):
                    state["quant_used"] = quantize_modules(torch, components_of(pipe), job["quant"], dev)
                pipe.to(dev)
                mode = "whole on the GPU"
            else:                          # model card: automatic CPU offload ~22 GB, plus layer streaming for 8 GB cards
                from diffusers import ComponentsManager
                manager = ComponentsManager()
                nf4_gpu = job.get("quant") == 4 and os.environ.get("TTM_BNB") == "1"
                pair_ref = {"pair": ()}

                def pair_strategy(hooks, model_id, model, execution_device):
                    """Keeps the language model and the depth decoder on the GPU together (the autoregressive step needs
                    both); for any other part, frees the largest residents until it fits."""
                    pair = pair_ref["pair"]
                    if any(model is m for m in pair):
                        return [h for h in hooks if not any(h.model is m for m in pair)]
                    try:
                        free = torch.cuda.mem_get_info()[0]
                    except Exception:
                        return list(hooks)
                    need = model.get_memory_footprint() + (512 << 20)
                    out = []
                    for h in sorted(hooks, key=lambda h: -h.model.get_memory_footprint()):
                        if need <= free:
                            break
                        out.append(h)
                        free += h.model.get_memory_footprint()
                    return out
                if nf4_gpu:
                    manager.enable_auto_cpu_offload(device=dev, offload_strategy=pair_strategy)
                else:
                    manager.enable_auto_cpu_offload(device=dev)
                pipe = ModularPipeline.from_pretrained(repo, components_manager=manager)
                pipe.load_components(dtype=torch.bfloat16)
                if job.get("quant"):
                    state["quant_used"] = quantize_modules(torch, components_of(pipe), job["quant"], dev)
                mode = "with CPU offloading"
                if nf4_gpu:
                    pair_ref["pair"] = (pipe.language_model, pipe.rvq_depth_decoder)
                    try:                       # the two are placed by the block itself, before each take
                        from accelerate.hooks import remove_hook_from_module
                        import types
                        for comp in pair_ref["pair"]:
                            remove_hook_from_module(comp)
                            # a placeholder hook: the pipeline reads its execution device from it; it moves nothing
                            comp._hf_hook = types.SimpleNamespace(execution_device=torch.device(dev),
                                                                  pre_forward=lambda module, *a, **k: (a, k),
                                                                  post_forward=lambda module, out: out)
                        state["nf4_pair"] = pair_ref["pair"]
                    except Exception as exc:
                        emit("log", text="Could not take the language model out of the automatic offloading (%s)." % str(exc)[:160])
                    try:
                        torch.cuda.empty_cache()
                        fp = {k: getattr(pipe, k).get_memory_footprint() / 2 ** 30 for k in ("language_model", "rvq_depth_decoder", "transformer")}
                        emit("log", text="4-bit sizes: language model %.2f GB, depth decoder %.2f GB, flow transformer %.2f GB; "
                                          "GPU free %.2f GB (the first two must fit together)." % (
                                              fp["language_model"], fp["rvq_depth_decoder"], fp["transformer"],
                                              torch.cuda.mem_get_info()[0] / 2 ** 30))
                    except Exception:
                        pass
                if vram < 24 * qf and state.get("quant_used") == 4:
                    emit("log", text="4-bit: the language model fits this GPU with CPU offloading, without layer streaming "
                                      "(streaming cannot move 4-bit weights).")
                elif vram < 24 * qf:
                    from diffusers.hooks import apply_group_offloading
                    try:
                        apply_group_offloading(pipe.language_model, onload_device=torch.device(dev), offload_type="leaf_level",
                                               use_stream=True)
                        mode = "with CPU offloading and layer streaming (small GPU: slow)"
                    except Exception as exc:
                        try:
                            apply_group_offloading(pipe.language_model, onload_device=torch.device(dev), offload_type="leaf_level",
                                                   low_cpu_mem_usage=True)
                            mode = "with CPU offloading and layer streaming (small GPU: slow)"
                        except Exception as exc2:
                            emit("log", text="Layer streaming is not possible here (%s): CPU offloading only." % str(exc2)[:160])
            emit("log", text="MiniMax Music 3 loaded %s%s." % (mode, " (GPU %.0f GB)" % vram if dev != "cpu" else ""))
            rate = int(getattr(pipe, "sampling_rate", 0) or job["rate"])

            def gen(prompt, seconds, seed, steps, guidance):
                nonlocal pipe
                if state.get("gen32") not in (None, gen):        # the float32 reload, once made
                    return state["gen32"](prompt, seconds, seed, steps, guidance)
                lyrics = job["lyrics"].strip() or instrumental_sections(seconds)
                if not job["lyrics"].strip():
                    emit("log", text="Instrumental structure for %d s: %s" % (int(seconds), " ".join(lyrics.split("\n"))))
                g = torch.Generator(dev).manual_seed(seed)
                # audio_duration is only an upper bound: the model ends where its song structure ends (a bare
                # [Instrumental] gave 21.8 s of 60). Instrumentals get sections sized to the length; the end token
                # is held up to 85% only, since holding it longer leaves silence where the model wanted to end.
                try:
                    fr = float(getattr(pipe, "frame_rate", 0) or 25.0)
                except Exception:
                    fr = 25.0
                hold = {"calls": 0, "until": 0}   # holding the end token makes the model fill time with silence: not used

                t_lm = time.monotonic()
                total_frames = max(1, int(float(seconds) * fr))

                def no_early_end(_mod, _inp, out_logits):
                    hold["calls"] += 1
                    c = hold["calls"]
                    if c % 25 == 0:          # the language model writes the song frame by frame: show how far it is
                        el = time.monotonic() - t_lm
                        emit("lm", take=state["take"], frames=c - 1, total=total_frames, fr=fr,
                             left=(el / max(1, c - 1)) * max(0, total_frames - c + 1))
                    if hold["calls"] <= hold["until"] and out_logits.shape[-1] > MINIMAX_END_TOKEN:
                        out_logits = out_logits.clone()
                        out_logits[..., MINIMAX_END_TOKEN] = -1e9
                        return out_logits
                    return None
                handle = None
                try:
                    handle = pipe.language_model.lm_head.register_forward_hook(no_early_end)
                except Exception as exc:
                    emit("log", text="Could not hold the end of the song (%s): the model may end the take early." % exc)
                if state.get("nf4_pair"):              # NF4 on a small GPU: language model + depth decoder on the GPU
                    pair = state["nf4_pair"]
                    try:                                # first the other parts back to RAM (offloading brings them when needed)
                        for comp in getattr(pipe, "components", {}).values():
                            if isinstance(comp, torch.nn.Module) and not any(comp is m for m in pair):
                                p0 = next(comp.parameters(), None)
                                if p0 is not None and p0.is_cuda:
                                    comp.to("cpu")
                    except Exception as exc:
                        emit("log", text="Could not move the other parts off the GPU (%s)." % str(exc)[:160])
                    torch.cuda.empty_cache()
                    for comp in pair:
                        comp.to(dev)
                    torch.cuda.empty_cache()
                try:
                    with torch.inference_mode():
                        out = pipe(prompt=prompt, lyrics=lyrics, audio_duration=float(seconds), generator=g, output="audios")
                except RuntimeError as exc:
                    if handle is not None:
                        handle.remove()
                        handle = None
                    if dev != "cpu" or "bfloat16" not in str(exc).lower() or state.get("cpu_dtype") == torch.float32:
                        raise
                    emit("log", text="An operation has no bfloat16 version on this CPU: reloading in float32 (~44 GB).")
                    state["cpu_dtype"] = torch.float32
                    pipe = None                                   # free the bfloat16 copy first
                    import gc
                    gc.collect()
                    g2, _ = load("cpu", False)
                    state["gen32"] = g2
                    return g2(prompt, seconds, seed, steps, guidance)
                finally:
                    if handle is not None:
                        handle.remove()
                a = out[0] if isinstance(out, (list, tuple)) else out
                if hasattr(a, "detach"):
                    a = a.detach().float().cpu().numpy()
                return np.asarray(a, dtype=np.float32), rate
            return gen, rate

        from diffusers import AceStepPipeline, StableAudioPipeline
        if fam == "stable":
            dtype = torch.float16 if dev == "cuda" else torch.float32
            pipe = StableAudioPipeline.from_pretrained(repo, torch_dtype=dtype, token=token)
        else:
            if dev == "cuda":
                dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float32
            else:
                dtype = torch.float32
            pipe = AceStepPipeline.from_pretrained(repo, torch_dtype=dtype, token=token)
            try:
                pipe.vae.enable_tiling()           # keeps the decoding of long songs within memory
            except Exception:
                pass
        if job.get("quant"):
            state["quant_used"] = quantize_modules(torch, components_of(pipe), job["quant"], dev)
        if dev == "cuda" and offload:
            pipe.enable_model_cpu_offload()
            emit("log", text="GPU memory %.0f GB: parts of the model wait in the computer's memory until used." % vram)
        else:
            pipe = pipe.to(dev)
        pipe.set_progress_bar_config(disable=True)
        sig = set(inspect.signature(pipe.__call__).parameters)
        rate = int(getattr(pipe, "sample_rate", 0) or getattr(pipe.vae, "sampling_rate", 0) or job["rate"])

        def gen(prompt, seconds, seed, steps, guidance):
            state["steps"] = steps
            g = torch.Generator(device="cpu").manual_seed(seed)
            args = {"prompt": prompt, "num_inference_steps": steps, "generator": g}
            if fam == "stable":
                args.update(audio_end_in_s=float(seconds), guidance_scale=guidance)
                if job["negative"]:
                    args["negative_prompt"] = job["negative"]
            else:
                lyrics = job["lyrics"].strip() or "[Instrumental]"
                args.update(lyrics=lyrics, audio_duration=float(seconds), vocal_language=job["language"],
                            guidance_scale=guidance, shift=3.0)
                if job["bpm"] > 0:
                    args["bpm"] = int(job["bpm"])
                if job["key"]:
                    args["keyscale"] = job["key"]
            if "callback_on_step_end" in sig:
                args["callback_on_step_end"] = lambda _p, step, _t, kw: (step_cb(step, steps), kw)[1]
            elif "callback" in sig:
                args["callback"] = lambda step, _t, _l: step_cb(step, steps)
                args["callback_steps"] = 1
            with torch.inference_mode():
                out = pipe(**args)
            a = out.audios[0]
            if hasattr(a, "detach"):
                a = a.detach().float().cpu().numpy()
            return np.asarray(a, dtype=np.float32), rate
        return gen, rate

    emit("status", phase="loading", message="Loading %s on %s (the first time downloads it into the worker's cache)…" % (repo, where))
    t_load = time.monotonic()
    offload = device == "cuda" and fam in ("stable", "acestep") and vram < job["need_gb"] * Q_FACTOR[job.get("quant") or 0]
    try:
        gen, rate = load(device, offload)
    except Exception as exc:
        text = str(exc)
        if "401" in text or "403" in text or "gated" in text.lower() or type(exc).__name__ == "GatedRepoError":
            raise RuntimeError("Hugging Face refused access to %s. It is gated: accept its terms on huggingface.co/%s with "
                               "your account, then save that account's token in EsaSim (Profile > Keys) or in the "
                               "block's Hugging Face token." % (repo, repo)) from None
        if device == "cuda" and is_oom(exc):
            import gc
            exc.__traceback__ = None              # release the half-loaded model held by the traceback's frames
            gc.collect()
            torch.cuda.empty_cache()
            if fam == "minimax":
                try:
                    free_b, total_b = torch.cuda.mem_get_info()
                    mem = "%.1f of %.1f GB of GPU memory free" % (free_b / 1e9, total_b / 1e9)
                except Exception:
                    mem = "GPU memory unknown"
                host = "cuda" not in text.lower() and "gpu" not in text.lower()
                emit("log", text="Loading ran out of %s memory (%s): %s" % ("the computer's" if host else "GPU", mem,
                                                                      text.strip().splitlines()[0][:220] if text.strip() else type(exc).__name__))
                if not job.get("quant") and job.get("quant_fallback"):
                    emit("log", text="Retrying once with 8-bit weights (about half the memory)…")
                    job["quant"] = 8
                    try:
                        gen, rate = load(device, offload)
                        exc = None
                    except Exception as exc2:
                        text = str(exc2)
                        gc.collect()
                        torch.cuda.empty_cache()
                        if not is_oom(exc2):
                            raise
                if exc is not None:
                    raise RuntimeError("MiniMax Music 3 did not fit when loading on this GPU (%.0f GB; %s). It usually fits "
                                       "with offloading: close programs using the GPU (games, 3D apps, other runs) and try "
                                       "again, choose Quantization 8-bit, or Run on: CPU." % (vram, mem)) from None
            elif fam in ("stable", "acestep") and not offload:
                emit("log", text="Not enough GPU memory to hold the model whole: loading it with offloading.")
                offload = True
                gen, rate = load(device, True)
            elif want.startswith("Auto"):
                emit("log", text="Not enough GPU memory for %s: falling back to the CPU." % repo)
                device, where = "cpu", "CPU (GPU memory too small)"
                gen, rate = load("cpu", False)
            else:
                raise RuntimeError("Not enough GPU memory for %s (%.0f GB): choose a smaller model or Run on: Auto." % (repo, vram)) from None
        else:
            raise
    load_s = round(time.monotonic() - t_load, 1)
    emit("loaded", load_s=load_s, rate=rate, device=device, where=where, quant=state.get("quant_used", 0))

    for i, take in enumerate(job["takes"]):
        state["take"] = i + 1
        emit("status", phase="generating", message="Composing take %d of %d (seed %d)…" % (i + 1, len(job["takes"]), take["seed"]), current=i + 1)
        t0 = time.monotonic()
        try:
            audio, sr = gen(job["prompt"], job["seconds"], take["seed"], job["steps"], job["guidance"])
            if fam == "minimax" and device == "cuda":     # it decides where a song ends: retry short songs
                def secs(a, r):
                    return max(np.asarray(a).shape) / float(r)
                tries = 0
                while tries < 3 and secs(audio, sr) < 0.9 * float(job["seconds"]):
                    tries += 1
                    seed2 = take["seed"] + 100003 * tries
                    emit("log", text="The model ended the song at %.1f s of the %d s asked: trying again with seed %d "
                                      "(%d of 3; the longest take is kept)." % (secs(audio, sr), int(job["seconds"]), seed2, tries))
                    emit("status", phase="generating", message="Take %d of %d ended early (%.0f s): trying another seed (%d of 3)…" % (
                        i + 1, len(job["takes"]), secs(audio, sr), tries), current=i + 1)
                    a2, sr2 = gen(job["prompt"], job["seconds"], seed2, job["steps"], job["guidance"])
                    if secs(a2, sr2) > secs(audio, sr):
                        audio, sr = a2, sr2
                        take["seed"] = seed2
        except Exception as exc:
            if device == "cuda" and is_oom(exc):
                raise RuntimeError("The GPU ran out of memory while composing (%s, %g s). Choose a shorter length or a smaller model." % (repo, job["seconds"])) from None
            raise
        audio = np.asarray(audio, dtype=np.float32)
        while audio.ndim > 2:                    # (batch, channels, samples) -> (channels, samples)
            audio = audio[0] if audio.shape[0] == 1 or audio.ndim > 3 else audio.reshape(-1, audio.shape[-1])
        if audio.ndim == 1:
            audio = audio[None, :]
        if audio.ndim == 2 and audio.shape[0] > 8 and audio.shape[1] <= 8:
            audio = audio.T                      # -> (channels, samples)
        audio = audio[:, : int(round(job["seconds"] * sr))]
        bad = int((~np.isfinite(audio)).sum())
        if bad:
            emit("log", text="WARNING: %d non-finite samples in take %d were set to silence." % (bad, i + 1))
            audio = np.nan_to_num(audio, nan=0.0, posinf=0.0, neginf=0.0)
        audio = audio - audio.mean(axis=1, keepdims=True)
        peak = float(np.abs(audio).max()) if audio.size else 0.0
        if peak > 0:
            audio = audio * min(0.89 / peak, 20.0)            # peak at -1 dBFS
        n = audio.shape[1]
        fi, fo = min(n // 4, int(0.01 * sr)), min(n // 4, int(0.08 * sr))
        if fam == "minimax":
            got = n / float(sr)
            if got >= 0.98 * float(job["seconds"]):
                fo = min(n // 4, int(2.5 * sr))            # the length cut the song: fade it out
            elif got < 0.9 * float(job["seconds"]):
                emit("log", text="The model ended this song at %.1f s of the %d s asked (it decides where a song ends; "
                                  "lyrics or more [section] tags make longer songs)." % (got, int(job["seconds"])))
        if fi > 0:
            audio[:, :fi] *= np.linspace(0, 1, fi, dtype=np.float32)
        if fo > 0:
            audio[:, -fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
        path = os.path.join(job["work"], take["name"])
        sf.write(path, audio.T, sr, subtype="PCM_16")
        emit("take", i=i + 1, path=path, name=take["name"], seed=take["seed"], seconds=round(n / sr, 2), rate=sr,
             channels=int(audio.shape[0]), made_in_s=round(time.monotonic() - t0, 1))
        del audio
        if device == "cuda":
            torch.cuda.empty_cache()
    emit("done", load_s=load_s, where=where, device=device)

try:
    main()
except Exception as exc:
    emit("error", message=str(exc) or type(exc).__name__, trace=traceback.format_exc()[-3000:])
    sys.exit(1)
'''


# ---------------------------------------------------------------- takes library on the worker
LIB_MAX = 150
LIB_META = ("track", "take", "model", "repo", "seed", "seconds", "rate", "channels", "bpm", "key", "made_in_s", "device",
            "quantization", "prompt")


def _safe_id(v):
    return re.sub(r"[^0-9A-Za-z-]+", "-", str(v)).strip("-")[:24]


def this_run_id(ctx):
    for a in ("run_id", "job_id", "job"):
        v = getattr(ctx, a, None)
        if isinstance(v, (int, str)) and _safe_id(v):
            return _safe_id(v)
    for k in ("ESASIM_RUN_ID", "ESASIM_JOB_ID", "ESASIM_JOB"):
        if os.environ.get(k) and _safe_id(os.environ[k]):
            return _safe_id(os.environ[k])
    here = os.path.abspath(os.getcwd())
    job = os.path.dirname(here)
    if os.path.basename(os.path.dirname(job)) == "jobs" and _safe_id(os.path.basename(job)):
        return _safe_id(os.path.basename(job))
    import time as _t
    return _t.strftime("%y%m%d%H%M%S")


class Library:
    """The takes made on this worker, kept in its cache so that every run can hand the earlier ones back to the takes
    view (a view only reads the files of the run it shows). Cleared with the worker's cache; a take deleted in the view
    is removed at the end of the next run."""

    def __init__(self, ctx):
        self.ctx = ctx
        self.dir = data_dir("text-to-music-library")
        self.ix = os.path.join(self.dir, "index.json")
        self.run = this_run_id(ctx)
        try:
            with open(self.ix, encoding="utf-8") as fh:
                self.idx = json.load(fh)
        except Exception:
            self.idx = {"takes": []}
        self.idx.setdefault("takes", [])
        nxt = int(self.idx.get("next") or 1)    # track numbers: one counter for every take, never reused
        for e in sorted(self.idx["takes"], key=lambda x: x.get("added") or 0):
            m = e.setdefault("meta", {})
            if not m.get("track"):
                m["track"] = nxt
                nxt += 1
            else:
                nxt = max(nxt, int(m["track"]) + 1)
        self.idx["next"] = nxt

    def next_track(self):
        n = int(self.idx.get("next") or 1)
        self.idx["next"] = n + 1
        return n

    def save(self):
        tmp = self.ix + ".tmp"
        with open(tmp, "w", encoding="utf-8") as fh:
            json.dump(self.idx, fh)
        os.replace(tmp, self.ix)

    @staticmethod
    def _put(src, dst):
        if os.path.exists(dst):
            return
        try:
            os.link(src, dst)                 # same disk: no copy
        except Exception:
            shutil.copyfile(src, dst)

    def _drop(self, e):
        for fn in (e.get("file"), e.get("mp3")):
            if fn:
                try:
                    os.remove(os.path.join(self.dir, e["run"], fn))
                except OSError:
                    pass
        try:
            os.rmdir(os.path.join(self.dir, e["run"]))
        except OSError:
            pass

    def add(self, row, wav, mp3=None, run=None):
        run = run or self.run
        sub = os.path.join(self.dir, run)
        os.makedirs(sub, exist_ok=True)
        e = {"run": run, "file": os.path.basename(wav), "mp3": os.path.basename(mp3) if mp3 else "",
             "meta": {k: row.get(k) for k in LIB_META if row.get(k) not in (None, "")}, "added": os.path.getmtime(wav)}
        if not e["meta"].get("track"):
            e["meta"]["track"] = self.next_track()
        self._put(wav, os.path.join(sub, e["file"]))
        if mp3:
            self._put(mp3, os.path.join(sub, e["mp3"]))
        self.idx["takes"] = [x for x in self.idx["takes"] if not (x["run"] == run and x["file"] == e["file"])] + [e]

    def trim(self):
        t = sorted(self.idx["takes"], key=lambda x: x.get("added") or 0)
        for e in t[:-LIB_MAX]:
            self._drop(e)
        self.idx["takes"] = t[-LIB_MAX:]

    def forget(self, stems):
        stems = set(stems)                    # "run|stem" (takes of different runs can share a file name), or "*"
        keep = []
        for e in self.idx["takes"]:
            if "*" in stems or ("%s|%s" % (e["run"], e["file"][:-4])) in stems:
                self._drop(e)
            else:
                keep.append(e)
        gone = len(self.idx["takes"]) - len(keep)
        self.idx["takes"] = keep
        return gone

    def import_jobs(self):
        """Once: the takes of runs made on this worker before the library existed, from their job folders."""
        if self.idx.get("imported"):
            return 0
        self.idx["imported"] = True
        here = os.path.abspath(os.getcwd())
        job = os.path.dirname(here)
        jobs = os.path.dirname(job)
        if os.path.basename(jobs) != "jobs":
            return 0
        n = 0
        try:
            dirs = sorted([d for d in os.scandir(jobs) if d.is_dir() and d.path != job], key=lambda d: d.stat().st_mtime)[-80:]
        except OSError:
            return 0
        for d in dirs:
            found = {}
            for root, _, files in os.walk(d.path):
                for f in files:
                    found.setdefault(f, os.path.join(root, f))
            if "music.csv" not in found:
                continue
            try:
                with open(found["music.csv"], newline="", encoding="utf-8") as fh:
                    rows = list(csv.DictReader(fh))
            except Exception:
                continue
            for r in rows:
                wav = found.get(r.get("file") or "")
                if not wav:
                    continue
                try:
                    self.add(r, wav, found.get(r.get("mp3") or "") if r.get("mp3") else None, run=_safe_id(d.name))
                    n += 1
                except Exception:
                    pass
        return n

    def export(self):
        """The earlier takes go out with this run, named r<run>__<file>, with library.csv (their run and settings)."""
        rows = []
        for e in self.idx["takes"]:
            if e["run"] == self.run:
                continue
            src = os.path.join(self.dir, e["run"], e["file"])
            if not os.path.exists(src):
                continue
            name = "r%s__%s" % (e["run"], e["file"])
            self._put(src, self.ctx.output("music", name))
            mp3 = ""
            if e.get("mp3") and os.path.exists(os.path.join(self.dir, e["run"], e["mp3"])):
                mp3 = "r%s__%s" % (e["run"], e["mp3"])
                self._put(os.path.join(self.dir, e["run"], e["mp3"]), self.ctx.output("mp3", mp3))
            row = {"run": e["run"], "file": name, "mp3": mp3}
            row.update(e.get("meta") or {})
            rows.append(row)
        if rows:
            fields = []
            for r in rows:
                for k in r:
                    if k not in fields:
                        fields.append(k)
            with open(self.ctx.output("table", "library.csv"), "w", newline="", encoding="utf-8") as fh:
                w = csv.DictWriter(fh, fieldnames=fields)
                w.writeheader()
                w.writerows(rows)
        return len(rows)

    def announce(self):
        """The list of earlier takes, live at the start of the run: the takes view keeps them in its list while the run
        composes (their files can be opened when the run ends)."""
        items = []
        for e in self.idx["takes"]:
            if e["run"] == self.run or not os.path.exists(os.path.join(self.dir, e["run"], e["file"])):
                continue
            m = dict(e.get("meta") or {})
            if m.get("prompt"):
                m["prompt"] = str(m["prompt"])[:400]
            items.append({"run": e["run"], "file": e["file"], "mp3": e.get("mp3") or "", "meta": m})
        for k in range(0, len(items), 25):
            try:
                self.ctx.telemetry("ttm_library", {"part": k // 25, "of": (len(items) + 24) // 25, "takes": items[k:k + 25]})
            except Exception:
                return

    def serve(self):
        """While the run goes, the takes view can ask for an earlier take (ttm_need {ids: ["run|stem"]}): its MP3 goes
        out on the live channel ttm_audio, so it plays before the run ends (views cannot open other runs' files)."""
        import threading
        import time as _t
        self.closed = False
        if getattr(self, "_thread", None) is not None and self._thread.is_alive():
            return
        sent = getattr(self, "_sent", None) or set()
        self._sent = sent

        def loop():
            while not self.closed:
                try:
                    msgs = self.ctx.messages("ttm_need") or []
                except Exception:
                    msgs = []
                for m in msgs if isinstance(msgs, list) else [msgs]:
                    d = m.get("data", m) if isinstance(m, dict) else m
                    ids = d.get("ids") if isinstance(d, dict) else d
                    for i in (ids if isinstance(ids, (list, tuple)) else []):
                        if isinstance(i, str) and i not in sent:
                            sent.add(i)
                            try:
                                self.send_audio(i)
                            except Exception as exc:
                                self.ctx.log("Earlier take %s not sent (%s)." % (i, str(exc)[:120]))
                _t.sleep(0.7)

        self._thread = threading.Thread(target=loop, daemon=True)
        self._thread.start()

    def send_audio(self, ident):
        run, _, st = ident.partition("|")
        hit = [e for e in self.idx["takes"] if e["run"] == run and e["file"][:-4] == st]
        if not hit:
            return
        e = hit[0]
        fn = e.get("mp3") or e["file"]
        path = os.path.join(self.dir, run, fn)
        if not os.path.exists(path) or os.path.getsize(path) > 25 * 2 ** 20:
            return
        with open(path, "rb") as fh:
            b64 = base64.b64encode(fh.read()).decode("ascii")
        mime = "audio/mpeg" if fn.lower().endswith(".mp3") else "audio/wav"
        piece = 45000                       # EsaSim refuses telemetry items over 60 KB
        parts = max(1, (len(b64) + piece - 1) // piece)
        for k in range(parts):
            self.ctx.telemetry("ttm_audio", {"id": ident, "part": k, "parts": parts, "mime": mime,
                                             "b64": b64[k * piece:(k + 1) * piece]})
        self.ctx.log("Earlier take %s sent to the takes view (%.1f MB)." % (ident, len(b64) * 0.75 / 2 ** 20))

    def forget_from_view(self):
        """Takes deleted in the takes view arrive as messages ttm_forget {stems: [...]} ("*" for all)."""
        stems = []
        try:
            msgs = self.ctx.messages("ttm_forget") or []
        except Exception:
            msgs = []
        for m in msgs if isinstance(msgs, list) else [msgs]:
            d = m.get("data", m) if isinstance(m, dict) else m
            if isinstance(d, dict):
                d = d.get("stems") or []
            if isinstance(d, (list, tuple)):
                stems += [str(s) for s in d]
        return self.forget(stems) if stems else 0


def run(ctx):
    p = ctx.params
    hb = {"phase": "preparing", "message": "Preparing", "percent": 1}
    stop = threading.Event()

    def status(phase, message, pct=None, **extra):
        if pct is not None:
            hb["percent"] = int(pct)
            ctx.progress(int(pct), message)
        hb.update(phase=phase, message=message)
        d = {"phase": phase, "message": message, "percent": hb["percent"], "block": "music"}
        if hb.get("session"):
            d.update(session=True, job=hb.get("job"))
        d.update(extra)
        ctx.telemetry("studio_status", d)
        ctx.log("[music] " + message)

    def heartbeat():
        while not stop.wait(15):
            try:
                ctx.progress(int(hb["percent"]), hb["message"])
                beat = {"phase": hb["phase"], "message": hb["message"], "percent": hb["percent"], "block": "music", "heartbeat": True}
                if hb.get("session"):
                    beat.update(session=True, job=hb.get("job"))
                ctx.telemetry("studio_status", beat)
            except Exception:
                pass

    threading.Thread(target=heartbeat, daemon=True).start()
    try:
        if p.get("session") in (True, "true", "True", 1, "1"):
            return session(ctx, p, status, hb)
        res = compose(ctx, p, status, hb) or {}
        lib = res.pop("_lib", None)
        if wants_session(ctx):                 # started by the Music Studio: stay open for the next songs
            return session(ctx, p, status, hb, lib=lib, first=res)
        if lib is not None:
            lib.closed = True
        return res
    finally:
        stop.set()


def wants_session(ctx, wait=4.0):
    """The Music Studio sends ttm_session right after it starts a run: such a run becomes a composing session."""
    import time as _t
    end = _t.time() + wait
    while True:
        try:
            msgs = ctx.messages("ttm_session")
        except Exception:
            return False
        if msgs:
            return True
        if _t.time() > end:
            return False
        _t.sleep(0.5)


SESSION_IDLE_S = 2 * 3600


def session(ctx, p, status, hb, lib=None, first=None):
    """A composing session (started by the Music Studio): the run stays open and composes each new song the Studio sends
    (message ttm_compose {id, params}), so the views are not reloaded by a new run for every song. The model process
    ends after each song (the GPU is free between songs); the session ends after SESSION_IDLE_S without a new song."""
    import time as _t
    hb["session"] = True
    try:
        if first is not None:                  # the first song is made: keep its library and wait for the next
            if lib is not None:
                lib.serve()
            raise StopIteration
        lib = Library(ctx)
        imported = lib.import_jobs()
        if imported:
            ctx.log("Takes library: %d takes of earlier runs on this worker added." % imported)
        gone = lib.forget_from_view()
        lib.trim()
        lib.save()
        n = lib.export()
        lib.announce()
        lib.serve()
        ctx.log("Takes library: %d earlier take%s handed back to the takes view%s." % (
            n, "" if n == 1 else "s", (", %d deleted" % gone) if gone else ""))
    except StopIteration:
        pass
    except Exception as exc:
        ctx.log("Takes library not available (%s): only this session's takes can be played." % str(exc)[:160])
        lib = None
    job, k, made, seen = {"id": "first", "params": {}}, 0, 0, set()
    since = _t.time()
    if first is not None:
        job, k, made = None, 1, int(first.get("takes") or 0)
        ctx.log("Session: open for the next songs from the Music Studio.")
        status("idle", "Ready for the next song: describe it in Start Here and press Compose. This session closes after "
                       "%d hours without a new song." % (SESSION_IDLE_S // 3600), 100)
    while True:
        if job is not None:
            k += 1
            hb["job"] = job["id"]
            q = dict(p)
            q.update({a: b for a, b in (job.get("params") or {}).items() if a not in ("session", "token")})
            q["_prefix"] = "s%02d_" % k
            ctx.log("Session: song %d." % k)
            try:
                made += int((compose(ctx, q, status, hb, lib=lib) or {}).get("takes") or 0)
            except Exception as exc:
                status("failed", str(exc)[:300] or "The song could not be composed.", hb["percent"])
            job = None
            since = _t.time()
            status("idle", "Ready for the next song: describe it in Start Here and press Compose. This session closes after "
                           "%d hours without a new song." % (SESSION_IDLE_S // 3600), 100)
        try:
            msgs = ctx.messages("ttm_compose") or []
        except Exception:
            msgs = []
        for m in msgs if isinstance(msgs, list) else [msgs]:
            d = m.get("data", m) if isinstance(m, dict) else None
            if not isinstance(d, dict) or not d.get("id") or d["id"] in seen:
                continue
            seen.add(d["id"])
            job = {"id": d["id"], "params": d.get("params") if isinstance(d.get("params"), dict) else {}}
            break
        if job is not None:
            continue
        left = time_left(ctx)
        if _t.time() - since > SESSION_IDLE_S or (left is not None and left < 600):
            break
        _t.sleep(1)
    if lib is not None:
        lib.closed = True
    hb["job"] = None
    status("done", "Session closed after %d song%s; the next Compose opens a new one." % (k, "" if k == 1 else "s"), 100)
    return {"takes": made, "songs": k, "session": True}


def compose(ctx, p, status, hb, lib=None):
    import numpy as np
    import soundfile as sf

    in_session = lib is not None
    prefix = str(p.get("_prefix") or "")
    try:                                       # the earlier takes go back to the takes view with this run
        if in_session:
            raise StopIteration
        lib = Library(ctx)
        imported = lib.import_jobs()
        if imported:
            ctx.log("Takes library: %d takes of earlier runs on this worker added." % imported)
        gone = lib.forget_from_view()
        lib.trim()
        lib.save()
        n = lib.export()
        lib.announce()
        lib.serve()
        ctx.log("Takes library: %d earlier take%s handed back to the takes view%s." % (
            n, "" if n == 1 else "s", (", %d deleted" % gone) if gone else ""))
    except StopIteration:
        pass
    except Exception as exc:
        ctx.log("Takes library not available (%s): only this run's takes can be played." % str(exc)[:160])
        lib = None

    # ---- settings
    label = str(p.get("model") or "").strip() or next(iter(MODELS))
    if label == OTHER:
        repo = str(p.get("model_id") or "").strip()
        if not repo:
            raise ValueError("Model: Other needs a Hugging Face model id (owner/name) in Other model.")
        family = FAMILY_OF_CUSTOM.get(str(p.get("custom_family") or "MusicGen"), "musicgen")
        rates = {"musicgen": 32000, "melody": 32000, "stable": 44100, "acestep": 48000, "minimax": 44100}
        params_b, channels, max_s, rate, need, licence = "?", 2, MAX_SECONDS[family], rates[family], 20, "see its model card"
    else:
        if label not in MODELS:          # accept the start of a label too (e.g. "MusicGen Small")
            hits = [k for k in MODELS if k.lower().startswith(label.lower())]
            if not hits:
                raise ValueError("Unknown model %r." % label)
            label = hits[0]
        repo, family, params_b, channels, max_s, rate, need, licence = MODELS[label]

    prompt = str(p.get("prompt") or "").strip()
    if not prompt:
        raise ValueError("Describe the music to compose.")
    count = max(1, min(50, int(p.get("count") or 1)))
    asked = float(p.get("seconds") or 0) or (30.0 if family in SONG_FAMILIES else 15.0)
    seconds = max(10.0 if family in SONG_FAMILIES else 1.0, min(float(max_s), asked))
    if asked > max_s:
        ctx.log("Length capped at %g s for %s." % (max_s, repo))
    seed0 = int(p.get("seed") or 0) or random.SystemRandom().randint(1, 2 ** 30)
    bpm = max(0, min(300, int(p.get("bpm") or 0)))
    key = str(p.get("key") or "Auto").strip()
    key = "" if key.lower().startswith("auto") else key
    lyrics = str(p.get("lyrics") or "")
    language = (str(p.get("language") or "en").split(" ")[0] or "en").lower()
    negative = str(p.get("negative") or "").strip()
    device = str(p.get("device") or "Auto (GPU if present)")
    quant = {"8": 8, "4": 4}.get(str(p.get("quant") or "None").strip()[:1], 0)
    turbo = family == "acestep" and "turbo" in repo.lower()
    steps = int(p.get("steps") or 0)
    if family == "minimax":
        steps = 0                                  # MiniMax Music 3 uses its own schedule
    elif family == "acestep":
        steps = steps or (8 if turbo else 50)
    elif family == "stable":
        steps = steps or (100 if not device.startswith("CPU") else 50)
    else:
        steps = steps or int(seconds * 50)         # MusicGen: tokens, set by the length (shown, not used)
    guidance = float(p.get("guidance") or 0) or {"musicgen": 3.0, "melody": 3.0, "stable": 7.0, "minimax": 0.0}.get(
        family, 1.0 if turbo else 7.0)
    if family == "minimax":
        guidance = 0.0                             # not a setting of MiniMax Music 3
    if turbo and guidance > 1:
        ctx.log("ACE-Step Turbo is guidance-distilled: Guidance is ignored.")
    text_prompt = prompt
    if family == "minimax":           # the model card's labelled caption style: "Genre: …. BPM: 96. Key: C major."
        parts = [prompt.rstrip(" .") + "."]
        if bpm and "bpm" not in prompt.lower():
            parts.append("BPM: %d." % bpm)
        if key and key.lower() not in prompt.lower():
            parts.append("Key: %s." % key)
        if not lyrics.strip():
            parts.append("Instrumental, no vocals.")
        text_prompt = " ".join(parts)
    elif family != "acestep":          # the other models only read the prompt: put tempo and key into it
        if bpm and "bpm" not in prompt.lower():
            text_prompt += ", %d BPM" % bpm
        if key and key.lower() not in prompt.lower():
            text_prompt += ", in %s" % key
        if lyrics.strip() and family != "minimax":
            ctx.log("Lyrics are only sung by ACE-Step 1.5 and MiniMax Music 3; %s ignores them." % repo)

    token = None
    if p.get("token_env"):
        token = os.environ.get(str(p["token_env"])) or None
    token = token or os.environ.get("HF_TOKEN") or os.environ.get("HUGGING_FACE_HUB_TOKEN") or None
    if family == "stable" and not token:
        status("auth_required", "Stable Audio Open is gated: accept its terms on Hugging Face and save your token "
                                "(Profile > Keys, or the block's Hugging Face token).", 2)
        raise ValueError("Stable Audio Open 1.0 needs a Hugging Face token: accept the licence on "
                         "https://huggingface.co/stabilityai/stable-audio-open-1.0, then save your token in your EsaSim "
                         "profile (Profile > Keys) or in the Text to music block's Hugging Face token.")

    slug = re.sub(r"[^a-z0-9]+", "-", repo.split("/")[-1].lower()).strip("-")
    takes = [{"seed": seed0 + k, "name": "music_%02d_%s_seed%d.wav" % (k + 1, slug, seed0 + k)} for k in range(count)]
    status("preparing", "%d take%s of %g s with %s." % (count, "s" * (count > 1), seconds, label), 1,
           total=count, model=label)
    limit = getattr(ctx, "max_minutes", None)
    ctx.log("Run time limit: %s." % ("none (the run goes on until every take is made)" if not limit else
                                     "%s minutes (Stop after); takes that cannot finish before it are not started" % limit))

    # ---- the isolated runtime, then the child process that runs the model
    site, versions = ensure_runtime(ctx, status)
    if family == "minimax" and not has_minimax(site):
        status("installing", "MiniMax Music 3 is not in diffusers %s yet: installing diffusers from its merged commit "
                             "into a second runtime folder (once per worker)…" % versions.get("diffusers", "?"), 4)
        site, versions = ensure_runtime(ctx, status, [MINIMAX_DIFFUSERS] + REQS[1:])
        if not has_minimax(site):
            raise RuntimeError("This diffusers build does not include MiniMax Music 3 (%s)." % versions.get("diffusers"))
    qdir = ensure_torchao(ctx, status, site) if quant else None
    if quant and not qdir:
        quant = 0
    bdir = ensure_bnb(ctx, status, site) if quant == 4 and not device.startswith("CPU") else None
    quant_fallback = 0
    if not quant and family == "minimax" and not device.startswith("CPU"):       # a GPU run can retry at 8-bit if it does not fit
        qdir = ensure_torchao(ctx, status, site)
        quant_fallback = 8 if qdir else 0
    import tempfile
    work = tempfile.mkdtemp(prefix="run-", dir=data_dir("text-to-music-work"))   # not in the job folder: not a result
    job = {"parent_pid": os.getpid(), "family": family, "repo": repo, "device": device, "params_b": params_b,
           "need_gb": need, "rate": rate, "prompt": text_prompt, "lyrics": lyrics, "language": language, "bpm": bpm,
           "key": key, "negative": negative, "seconds": seconds, "steps": steps, "guidance": guidance,
           "takes": takes, "work": work, "quant": quant, "quant_fallback": quant_fallback}
    job_path = os.path.join(work, "job.json")
    with open(job_path, "w", encoding="utf-8") as fh:
        json.dump(job, fh)
    child = os.path.join(work, "ttm_child.py")
    with open(child, "w", encoding="utf-8") as fh:
        fh.write(CHILD)
    env = os.environ.copy()
    env["PYTHONPATH"] = (bdir + os.pathsep if bdir else "") + (qdir + os.pathsep if qdir else "") + child_path(site)
    if bdir:
        env["TTM_BNB"] = "1"
    env.update(PYTHONNOUSERSITE="1", PYTHONUNBUFFERED="1", PYTHONIOENCODING="utf-8", HF_HUB_DISABLE_TELEMETRY="1",
               HF_HUB_DISABLE_PROGRESS_BARS="1", HF_HUB_DISABLE_SYMLINKS_WARNING="1", TRANSFORMERS_VERBOSITY="error",
               DIFFUSERS_VERBOSITY="error", TOKENIZERS_PARALLELISM="false")
    hf = data_dir("huggingface")
    if "onedrive" not in hf.lower():
        env.setdefault("HF_HOME", hf)
    if token:
        env["HF_TOKEN"] = token

    status("loading", "Starting %s…" % repo, 8, model=label)
    proc = subprocess.Popen([sys.executable, "-u", child, job_path], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            env=env, cwd=work, text=True, encoding="utf-8", errors="replace")
    rows, tail, err, info = [], [], None, {"where": "?", "load_s": 0, "device": "?", "quant": 0}
    mp3_ok = [True]
    live = bool(p.get("stream_live", True))
    stopped_early = False
    t_start = time.monotonic()

    def ctx_elapsed():
        return time.monotonic() - t_start

    def pct_for(take, frac):
        return 12 + 86 * ((take - 1) + max(0.0, min(1.0, frac))) / count

    for line in proc.stdout:
        line = line.rstrip("\n")
        ev = None
        if line.startswith("{") and '"ev"' in line:
            try:
                ev = json.loads(line)
            except ValueError:
                ev = None
        if ev is None:
            if line.strip():
                tail = (tail + [line])[-60:]
                if not re.search(r"warn|deprecat|futurewarning", line, re.I):
                    ctx.log("  " + line[:300])
            continue
        kind = ev.get("ev")
        if kind == "log":
            ctx.log(ev.get("text", ""))
        elif kind == "device":
            info["where"] = ev.get("where")
            ctx.log("Running on %s%s." % (ev.get("where"), " (%.0f GB)" % ev["vram_gb"] if ev.get("vram_gb") else ""))
            left = time_left(ctx)
            if family == "minimax" and ev.get("device") == "cpu" and left is not None:
                per = CPU_MINIMAX_S_PER_S * seconds
                fit = int(max(0.0, left - 300) // per)
                ctx.log("Time check: about %s per %g-second take on this CPU; %s left before the run's Stop after." % (
                    hm(per), seconds, hm(left)))
                if fit < 1:
                    proc.terminate()
                    err = {"message": "A %g-second MiniMax Music 3 take needs about %s on this CPU, but this run stops after "
                                       "%s (Stop after). Raise Stop after in the run panel (for example to %d minutes), choose a "
                                       "shorter length, or run on a worker with an NVIDIA GPU." % (
                                           seconds, hm(per), ("%d minutes" % ctx.max_minutes) if getattr(ctx, "max_minutes", None) else hm(left) + " from now",
                                           int((per * count + 900) // 60 + 1))}
                    break
                if fit < count:
                    status("generating", "Only about %d of the %d takes fit before the run's Stop after (%s each): the "
                                         "takes made will be kept. Raise Stop after in the run panel for all of them." % (
                                             fit, count, hm(per)), None)
        elif kind == "status":
            status(ev.get("phase", "working"), ev.get("message", ""),
                   pct_for(ev["current"], 0) if ev.get("current") else 10, total=count, current=ev.get("current"))
        elif kind == "loaded":
            info.update(load_s=ev.get("load_s"), where=ev.get("where"), device=ev.get("device"), quant=ev.get("quant") or 0)
            status("model_ready", "Model ready on %s in %.0f s%s." % (ev.get("where"), ev.get("load_s") or 0,
                   ", %d-bit weights" % info["quant"] if info["quant"] else ""), 12)
        elif kind == "lm":
            frac = 0.85 * min(1.0, ev["frames"] / float(max(1, ev["total"])))
            hb["percent"] = int(pct_for(ev["take"], frac))
            left = ev.get("left") or 0
            hb["message"] = "Take %d of %d: writing the song, %.0f s of %.0f s%s" % (
                ev["take"], count, ev["frames"] / ev["fr"], ev["total"] / ev["fr"],
                " (about %s left, then the sound is rendered)" % hm(left + 180) if left > 0 else "")
            ctx.progress(hb["percent"], hb["message"])
            ctx.telemetry("studio_status", {"phase": "generating", "message": hb["message"], "percent": hb["percent"],
                                            "block": "music", "current": ev["take"], "total": count})
        elif kind == "step":
            frac = ev["step"] / max(1, ev["steps"])
            hb["percent"] = int(pct_for(ev["take"], frac))
            hb["message"] = "Composing take %d of %d — %d%%" % (ev["take"], count, round(100 * frac))
            ctx.progress(hb["percent"], hb["message"])
            ctx.telemetry("studio_status", {"phase": "generating", "message": hb["message"], "percent": hb["percent"],
                                            "block": "music", "current": ev["take"], "total": count})
        elif kind == "take":
            name = prefix + ev["name"]
            dst = ctx.output("music", name)
            shutil.copyfile(ev["path"], dst)
            mp3_name = ""
            if mp3_ok[0]:
                mp3_path = ctx.output("mp3", name[:-4] + ".mp3")
                try:
                    audio, sr = sf.read(ev["path"], dtype="float32")
                    sf.write(mp3_path, audio, sr, format="MP3")
                    mp3_name = name[:-4] + ".mp3"
                except Exception as exc:
                    mp3_ok[0] = False
                    try:
                        os.remove(mp3_path)
                    except OSError:
                        pass
                    ctx.log("MP3 copies are not available on this worker (%s): WAV files only." % str(exc)[:160])
            row = {"take": ev["i"], "file": name, "mp3": mp3_name, "model": label.split(" · ")[0], "repo": repo,
                   "parameters": params_b, "seed": ev["seed"], "seconds": ev["seconds"], "rate": ev["rate"],
                   "channels": ev["channels"], "steps": steps if family in ("stable", "acestep") else "",
                   "guidance": guidance if (guidance and not turbo) else "", "bpm": bpm or "", "key": key,
                   "lyrics": "yes" if (family in SONG_FAMILIES and lyrics.strip()) else "", "made_in_s": ev["made_in_s"],
                   "device": info["where"], "quantization": "%d-bit" % info["quant"] if info["quant"] else "none",
                   "prompt": prompt}
            if lib is not None:
                row = dict({"track": lib.next_track()}, **row)
            rows.append(row)
            if lib is not None:
                try:
                    lib.add(row, dst, mp3_path if mp3_name else None)
                    lib.save()
                except Exception as exc:
                    ctx.log("Take not kept in the library (%s)." % str(exc)[:160])
            ctx.log("%s: %.1f s of music in %.1f s (seed %d)" % (name, ev["seconds"], ev["made_in_s"], ev["seed"]))
            try:
                gaps = quiet_stretches(ev["path"])
                if gaps:
                    ctx.log("  Silent stretches in %s: %s" % (name, ", ".join("%.1f–%.1f s" % g for g in gaps)))
            except Exception:
                pass
            if live:
                send_live(ctx, row, ev["path"], mp3_path if mp3_name else None, count)
            status("generated", "Take %d of %d ready — %s (%.0f s)" % (ev["i"], count, name, ev["made_in_s"]),
                   pct_for(ev["i"], 1), current=ev["i"], total=count, file=name)
            left = time_left(ctx)
            if ev["i"] < count and left is not None and left < ev["made_in_s"] * 1.15 + 120:
                status("generated", "Stopping after %d of %d takes: the next one (about %s) would not finish before the "
                                    "run's Stop after (%s left). The takes made are kept; raise Stop after in the run "
                                    "panel to make more." % (ev["i"], count, hm(ev["made_in_s"]), hm(left)), None)
                stopped_early = True
                proc.terminate()
                break
        elif kind == "error":
            err = ev
        elif kind == "done":
            info.update(where=ev.get("where"), device=ev.get("device"))
    rc = proc.wait()
    if err or (rc != 0 and not stopped_early):
        shutil.rmtree(work, ignore_errors=True)
        if err and err.get("trace"):
            ctx.log(err["trace"])
        elif tail:
            ctx.log("\n".join(tail[-25:]))
        msg = (err or {}).get("message") or ("The model process stopped (exit code %s)." % rc)
        status("failed", msg[:300], hb["percent"])
        raise RuntimeError(msg)
    if not rows:
        raise RuntimeError("No music was made.")

    with open(ctx.output("table", prefix + "music.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    ctx.write_json("metadata", prefix + "generation.json", {
        "model": label, "repo": repo, "family": family, "parameters": params_b, "licence": licence,
        "prompt": prompt, "prompt_sent": text_prompt, "lyrics": lyrics if family in SONG_FAMILIES else "",
        "vocal_language": language if family == "acestep" else "", "bpm": bpm, "key": key, "negative": negative,
        "variations": count, "first_seed": seed0, "seconds": seconds, "steps": steps, "guidance": guidance,
        "device": info["where"], "model_load_s": info["load_s"], "runtime": versions, "takes": rows,
        "quantization": {"asked": quant, "used_bits": info["quant"]},
        "licence_note": "MusicGen: CC-BY-NC-4.0 (non-commercial). Stable Audio Open: Stability AI Community License. "
                        "ACE-Step 1.5: MIT. MiniMax Music 3: MiniMax-Music3 Community License (companies above "
                        "20 million USD of yearly revenue need MiniMax's written permission for commercial use; "
                        "disclose that published music is AI-generated). Check each model card before commercial use."})
    try:
        shutil.rmtree(work, ignore_errors=True)
    except Exception:
        pass
    if lib is not None:
        try:
            gone = lib.forget_from_view()
            lib.trim()
            lib.save()
            if gone:
                ctx.log("Takes library: %d take%s deleted from the list removed from this worker." % (gone, "" if gone == 1 else "s"))
        except Exception:
            pass
    status("done", "All %d take%s are ready: listen, rate and download them." % (len(rows), "s" * (len(rows) > 1)), 100,
           current=len(rows), total=count)
    return {"takes": len(rows), "model": label, "device": info["where"], "seconds": seconds, "_lib": lib}


def send_live(ctx, row, wav_path, mp3_path, count):
    """Each take is sent whole on the live channel music_clip (MP3, else WAV if small), so the takes view can play
    it while the next one is being composed. Pieces of 180 kB of base64."""
    path, mime = (mp3_path, "audio/mpeg") if mp3_path else (wav_path, "audio/wav")
    try:
        size = os.path.getsize(path)
        if size > 6 * 2 ** 20:
            return
        with open(path, "rb") as fh:
            b64 = base64.b64encode(fh.read()).decode("ascii")
    except OSError:
        return
    piece = 45000                      # EsaSim refuses telemetry items over 60 KB
    parts = max(1, (len(b64) + piece - 1) // piece)
    meta = {k: row[k] for k in ("take", "file", "model", "seed", "seconds", "device")}
    meta.update({k: row[k] for k in ("track", "bpm", "key") if row.get(k) not in (None, "")})
    meta["prompt"] = str(row.get("prompt") or "")[:300]
    for k in range(parts):
        d = {"file": row["file"], "part": k, "parts": parts, "b64": b64[k * piece:(k + 1) * piece], "mime": mime,
             "of": count}
        if k == 0:
            d.update(meta)
        try:
            ctx.telemetry("music_clip", d)
        except Exception as exc:          # live listening is a convenience: the files still come at the end
            ctx.log("Live copy of %s not sent (%s); it arrives with the run's files." % (row["file"], str(exc)[:120]))
            return
