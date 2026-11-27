# Ported from elvarofficial/teardown sfx/loudness.py @ a91262ac1109051e014662d42ecb0b7bc1f113b1
#   https://github.com/elvarofficial/teardown (identical to whaleyxbt/claude-motion sfx/loudness.py @ e627941)
# MIT License. Copyright (c) 2026 elvarofficial; Copyright (c) 2026 whaleyxbt. Full text: kit/sfx/LICENSE
# Changes for Video-DLC: same BS.1770 coefficients, gating and 4x windowed-sinc true peak, rewritten in numpy so a
# 5-minute mix measures in about a second (the pure-Python loops took minutes); the K-weighting runs as an FFT
# convolution with the filters' impulse response (8192 taps, tail below 1e-15); true peak checks every sample,
# not only those near the sample peak; added block_loudness() for the voice/music balance.
"""Integrated loudness (ITU-R BS.1770-4, EBU R128 gating) and true peak, for 48 kHz stereo numpy arrays."""

import math

import numpy as np

SR = 48000
# K-weighting at 48 kHz: high shelf, then high-pass (coefficients from BS.1770).
_SHELF = ((1.53512485958697, -2.69169618940638, 1.19839281085285), (-1.69065929318241, 0.73248077421585))
_HIGHPASS = ((1.0, -2.0, 1.0), (-1.99004745483398, 0.99007225036621))


def _biquad_py(x, coeffs):
    (b0, b1, b2), (a1, a2) = coeffs
    y = [0.0] * len(x)
    x1 = x2 = y1 = y2 = 0.0
    for i, xi in enumerate(x):
        yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, xi, y1, yi
        y[i] = yi
    return y


def _k_impulse(n=8192):
    imp = [1.0] + [0.0] * (n - 1)
    return np.array(_biquad_py(_biquad_py(imp, _SHELF), _HIGHPASS))


_K = _k_impulse()


def _fftconv(x, h, chunk=1 << 18):
    """Linear convolution x * h (overlap-add), truncated to len(x)."""
    x = np.asarray(x, dtype=np.float64)
    n, m = len(x), len(h)
    nfft = 1 << int(math.ceil(math.log2(chunk + m - 1)))
    H = np.fft.rfft(h, nfft)
    y = np.zeros(n + m - 1)
    for s in range(0, n, chunk):
        seg = x[s:s + chunk]
        out = np.fft.irfft(np.fft.rfft(seg, nfft) * H, nfft)[: len(seg) + m - 1]
        y[s:s + len(out)] += out
    return y[:n]


def k_weight(x):
    return _fftconv(x, _K)


def _block_powers(left, right, block=0.4, hop=0.1, sr=SR):
    kl, kr = k_weight(left), k_weight(right)
    cs = np.concatenate([[0.0], np.cumsum(kl * kl + kr * kr)])
    b, h = int(block * sr), int(hop * sr)
    if len(kl) < b:
        return np.zeros(0), b, h
    starts = np.arange(0, len(kl) - b + 1, h)
    return (cs[starts + b] - cs[starts]) / b, b, h


def _lufs(p):
    return -0.691 + 10 * np.log10(np.maximum(p, 1e-30))


def integrated_lufs(left, right, sr=48000):
    """Integrated loudness in LUFS; -inf for silence."""
    if sr != 48000:
        raise ValueError("K-weighting coefficients here are for 48 kHz")
    z, _, _ = _block_powers(left, right)
    z = z[(z > 0) & (_lufs(z) > -70)]
    if not len(z):
        return float("-inf")
    relative = _lufs(z.mean()) - 10
    gated = z[_lufs(z) > relative]
    return float(_lufs(gated.mean()))


def block_loudness(left, right):
    """Momentary loudness (400 ms blocks, 100 ms hop) in LUFS, and the block start times in seconds."""
    z, _, h = _block_powers(left, right)
    return _lufs(z), np.arange(len(z)) * h / SR


def _tp_kernels(taps=12):
    out = []
    for frac in (0.25, 0.5, 0.75):
        j = np.arange(-taps + 1, taps + 1)
        d = j - frac
        out.append(np.sinc(d) * 0.5 * (1 + np.cos(np.pi * d / taps)))
    return out


_TP = _tp_kernels()


def tp_envelope(x):
    """Per-sample true-peak estimate: max of |x| and the three 4x-interpolated points after each sample."""
    x = np.asarray(x, dtype=np.float64)
    env = np.abs(x)
    taps = len(_TP[0]) // 2
    for k in _TP:
        # value at i + frac = sum_j k[j] * x[i + j], j = -taps+1 .. taps
        v = np.convolve(x, k[::-1], mode="full")[taps: taps + len(x)]
        np.maximum(env, np.abs(v), out=env)
    return env


def true_peak(x, near=None):
    """Linear true peak: 4x windowed-sinc interpolation (near is accepted for compatibility and ignored)."""
    x = np.asarray(x, dtype=np.float64)
    if not len(x):
        return 0.0
    return float(tp_envelope(x).max())


def db(v):
    return 20 * math.log10(v) if v > 0 else float("-inf")
