# Render sandbox: where a skill's code runs.
# Matched to what the channel skills call for (see skills/*/SKILL.md):
#   ffmpeg/ffprobe (all), WhisperX / faster-whisper (TED-Ed, Viral, packaging),
#   pretty_midi + FluidSynth + a GM SoundFont (music), numpy/scipy/noisereduce (cleanup),
#   OpenCV + Pillow (Vox frames), cairosvg (thumbnails), Remotion + Chromium (TED-Ed, Viral),
#   fonts: Inter, Anton, Libre Caslon Text, Permanent Marker, Special Elite.
# It runs model-written code: no credentials inside, internal network only, CPU/memory caps.
FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      ffmpeg fluidsynth fluid-soundfont-gm curl ca-certificates git build-essential unzip \
      fontconfig fonts-dejavu fonts-liberation libcairo2 \
      # Chromium runtime libraries for Remotion's headless shell
      libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 \
      libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libpangocairo-1.0-0 \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# Python tools. torch is CPU-only to keep the image a sensible size.
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch torchaudio \
 && pip install --no-cache-dir numpy scipy pillow opencv-python-headless noisereduce pyloudnorm \
      pretty_midi faster-whisper whisperx cairosvg sherpa-onnx

# Fonts the skills ask for, from github.com/google/fonts (OFL)
RUN mkdir -p /usr/share/fonts/truetype/google && cd /usr/share/fonts/truetype/google \
 && for f in ofl/anton/Anton-Regular.ttf ofl/librecaslontext/LibreCaslonText%5Bwght%5D.ttf \
             ofl/permanentmarker/PermanentMarker-Regular.ttf ofl/specialelite/SpecialElite-Regular.ttf \
             ofl/inter/Inter%5Bopsz,wght%5D.ttf; do \
      curl -fsSLO "https://github.com/google/fonts/raw/main/$f" || echo "font missing: $f"; done \
 && fc-cache -f

RUN useradd -m runner && mkdir -p /work /opt/remotion-template && chown runner /work /opt/remotion-template
USER runner

# A warmed-up Remotion project. Skills copy it instead of installing from scratch.
# Pins follow the viral-animated-style skill's notes (Remotion 4.0.290 needs TypeScript 5.8).
WORKDIR /opt/remotion-template
RUN npm init -y >/dev/null \
 && npm install --no-audit --no-fund remotion@4.0.290 @remotion/cli@4.0.290 react@18 react-dom@18 typescript@5.8 \
 && npx remotion browser ensure

COPY --chown=runner server.py /srv/server.py
WORKDIR /work
ENV WORK_ROOT=/work \
    SOUNDFONT=/usr/share/sounds/sf2/FluidR3_GM.sf2 \
    REMOTION_TEMPLATE=/opt/remotion-template
EXPOSE 8787
CMD ["python", "/srv/server.py"]
