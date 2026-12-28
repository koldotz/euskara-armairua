#!/usr/bin/env python3
"""Audios de B1 Akademia (audio/b1/*.mp3), con voces sintéticas en euskera.

Lee los guiones de armairua-b1-azterketa.js (entzun) y los ejemplos de
armairua-b1-ikasgaiak.js y crea los que falten; con --dena, todos.

  pip install piper-tts      (hacen falta también node y ffmpeg)
  python3 tools/b1/audioak.py <carpeta con antton.onnx y maider.onnx> [--dena]

Voces Piper eu_ES «antton» y «maider» (rhasspy/piper-voices en Hugging Face),
entrenadas con los corpus de itzune (CC BY 4.0).
"""
import json, os, subprocess, sys, tempfile, wave

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'audio', 'b1')
JS = ("global.window={};require('./armairua-b1-ikasgaiak.js');require('./armairua-b1-azterketa.js');"
      "const o={};window.B1_IKASGAIAK.forEach(l=>l.ex.forEach((e,i)=>o[l.id+'-'+(i+1)]=[[i%2?'g':'e',e[0]]]));"
      "window.B1_AZTERKETA.ariketak.forEach(a=>{if(a.scr)o[a.id]=a.scr});console.log(JSON.stringify(o))")


def main():
    from piper_tts import PiperVoice, SynthesisConfig
    voices = {k: PiperVoice.load(os.path.join(sys.argv[1], v + '.onnx')) for k, v in (('g', 'antton'), ('e', 'maider'))}
    todo = json.loads(subprocess.run(['node', '-e', JS], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    os.makedirs(OUT, exist_ok=True)
    for name, turns in todo.items():
        mp3 = os.path.join(OUT, name + '.mp3')
        if os.path.exists(mp3) and '--dena' not in sys.argv:
            continue
        slow = 1.15 if name.startswith(('a2', 'sa', 'g')) else 1.05
        with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
            with wave.open(tmp.name, 'wb') as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
                for who, text in turns:
                    for c in voices[who].synthesize(text, syn_config=SynthesisConfig(length_scale=slow, noise_scale=0.5, noise_w_scale=0.333)):
                        w.writeframes(c.audio_int16_bytes)
                        w.writeframes(b'\0\0' * int(22050 * .25))
                    w.writeframes(b'\0\0' * int(22050 * (.7 if len(turns) > 1 else .1)))
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-af', 'loudnorm=I=-18', '-ar', '22050', '-ac', '1', '-b:a', '40k', mp3], check=True)


main()
