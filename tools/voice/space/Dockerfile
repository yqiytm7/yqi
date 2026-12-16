# YQI · Altron voice: RVC voice conversion server (CPU, Hugging Face free Space)
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ffmpeg build-essential portaudio19-dev libsndfile1 && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 1000 user
RUN git clone --depth 1 https://github.com/IAHispano/Applio /app/Applio
WORKDIR /app/Applio
RUN pip install --no-cache-dir torch torchaudio torchvision --index-url https://download.pytorch.org/whl/cpu
RUN sed -i -E '/^(torch|torchaudio|torchvision)([=<>~ ].*)?$/d' requirements.txt && pip install --no-cache-dir -r requirements.txt
RUN pip install --no-cache-dir fastapi uvicorn
RUN python core.py prerequisites --models || python core.py prerequisites
COPY --chown=user model /app/model
COPY --chown=user server.py /app/server.py
RUN chown -R user /app
USER user
ENV HOME=/home/user
EXPOSE 7860
CMD ["python", "-m", "uvicorn", "server:app", "--app-dir", "/app", "--host", "0.0.0.0", "--port", "7860"]
