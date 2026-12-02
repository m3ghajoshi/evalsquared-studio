# Render sandbox: where a skill's code runs (ffmpeg, Python audio tools, Node/Remotion).
# It runs model-written code, so: no credentials inside, internal network only,
# and cap CPU/memory in your orchestrator.
FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      ffmpeg fluidsynth fluid-soundfont-gm curl ca-certificates git build-essential \
      fonts-dejavu fonts-liberation libcairo2 \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# What the animation skills reach for. Skills can still pip/npm install more per run.
RUN pip install --no-cache-dir numpy scipy pillow noisereduce pretty_midi faster-whisper sherpa-onnx pycairo

RUN useradd -m runner && mkdir -p /work && chown runner /work
COPY server.py /srv/server.py
USER runner
ENV WORK_ROOT=/work
EXPOSE 8787
CMD ["python", "/srv/server.py"]
