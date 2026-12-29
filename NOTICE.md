# Third-party notices

Ravan itself is MIT-licensed (see `LICENSE`). The optional Verify feature
downloads the following third-party components on first use; they are not
bundled in this repository.

## TinyASR

- Project: tinyasr — on-device speech recognition library and INT4 models
  (TelegramMessenger / dkaraush), https://github.com/dkaraush/tinyasr
- Models: https://huggingface.co/TelegramMessenger/TinyASR (`en-fa` pack)
- License: Apache License 2.0, including the model files, per the upstream
  README and the Hugging Face model card.
- Ravan pins one tested revision and verifies SHA-256 hashes before running
  anything (see `scripts/verify`).

## Silero VAD

- The `silero_vad.onnx` voice-activity model shipped with TinyASR.
- License: MIT (Silero Team).

## YODAS

- TinyASR models were trained with YODAS v3 data.
- License: Creative Commons Attribution 3.0 (CC BY 3.0). Attribution as
  required by the upstream TinyASR license section.
