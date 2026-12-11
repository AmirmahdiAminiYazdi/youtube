# special-ai-robot-line (motion project)

Cinematic 3D Short, 1080x1920, 58.6 s (frame 0 returns at 58.45 s). Script and shot list: `channel/scripts/special-ai-robot-line.md`. Engine copied from `special-smart-glasses` (post pipeline with the sanitize pass, captions builder, CTA card).

- `assets/cine.js`: the city-block slab, shop with shutter and covered sign, clock, the viewer figure, 300 instanced queue robots, seven featured AI robots (stylized, name tags, no logos), props (cash, briefcase, rocket, note), shots on the take-1 word times.
- `compositions/hud.html`: hook, IN LINE counter, TOP OFFER with rolling numbers and bonus chips, OPENS IN countdown, silence dots, final numbered question card. `compositions/cta.html`: subscribe card 42.25-46.45 s. `compositions/captions.html`: `python3 scripts/build_captions.py`.
- Sound: `python3 scripts/make_sfx_line.py assets/audio/sfx.wav` (needs scipy).

Rebuild:
```bash
bash scripts/fetch-vendor.sh
cp ../../voiceover/special-ai-robot-line.mp3 assets/audio/vo.mp3
python3 scripts/build_captions.py
python3 scripts/make_sfx_line.py assets/audio/sfx.wav
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_BROWSER_PATH=/usr/bin/google-chrome
setsid -f nohup bash -c 'npx --yes hyperframes@0.9.8 render --format mp4 --quality delivery --fps 30 --workers 3 -o renders/raw.mp4' > /tmp/render.log 2>&1
bash scripts/finish.sh
```
Render here (4 cores, 3 workers): about 20 min for 1758 frames.
