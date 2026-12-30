# Model cards, provenance and hardware

## md-token-1

Task-specific medication BIO transformer. Built from scratch on 240 developer v1 and 128 developer v2 training lines with no clinical pretraining or external tokenizer. English pattern recognition only. Project and generated weight rights pending [clearance](CLEARANCE.md). [Training](../../research/phase3/train.py) uses 40 epochs of AdamW, seed 730, one thread and 65% random name replacement. Regex word and decimal tokens, lowercase vocabulary and number placeholder, learned positions, one 32-wide encoder layer, two attention heads, 64-wide feed-forward layer, token classifier, 17,025 parameters. No probability calibration. Invalid tag transitions, overlaps and inputs over 48 tokens abstain. Python and JS tokenization equivalence is limited to the tested character set.

[JS weights](../../dist/hybrid/token-model.json) use 179,347 bytes. SHA-256 `38f7ede18569fa52c61449df77c29b01884983c7dfc90c293566562255843a28`. Same-host retraining reproduced bytes and three checked tag sequences. Greedy span assembly can attach the wrong cue to an entity or mistake generic nouns for names. Only the opt-in agreement panel uses this model. No prescribing, clinical interpretation, autonomous normalization or transfer to the timeline.

## Qwen generation feasibility

[Qwen team, Qwen2.5-0.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/tree/9217f5db79a29953eb74d5343926648285ec7e67), Q4_K_M, 491,400,032 bytes. [Base instruction model](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775). General instruction following. Card and upstream LICENSE indicate Apache-2.0, license file SHA-256 `832dd9e00a68dd83b3c3fb9f5588dad7dcf337a0db50f7d9483f310cd292e92e`. Tokenizer embedded in GGUF. No separate tokenizer download. Training corpus rights have not been independently reconstructed. Only the offline inference experiment was approved. No redistribution, browser loading, project relicensing or third-party code from the model repository.

[Generator](../../research/phase3/generate.py) checks the pinned file size and SHA-256 before loading. Locked fictional inputs only. CPU llama.cpp backend with two threads, no GPU layers, ChatML, context 640, seed 730, greedy decoding up to 110 tokens. GBNF grammar limits keys and values to source-derived phrases up to six words. Explicit empty list allowed. Duplicate JSON keys and nonliteral values fail. The adapter requires unambiguous offsets, allowable action mappings and legal span order. Repeated phrases may therefore be rejected. Two local runs gave identical 48 outputs including failures. Runtime or hardware changes may alter decoding. [Results](STUDY.md) rule out enabling this path in the workspace.

## Models assessed without integration

- [d4data biomedical-ner-all](https://huggingface.co/d4data/biomedical-ner-all/tree/015a4050c9ac99722e61c547aa9b4282bcbedc7f). Apache-2.0 card, DistilBERT uncased WordPiece with medication, dosage and frequency entity tags. No scoped medication event relations. Hub safetensors metadata lists 265,722,260 bytes, SHA-256 `d744b846a71ce6ccdb49d7bfe5097eadc41e766ffd28481e1636ed796e820165`. The [MACCROBAT v2 metadata](https://api.figshare.com/v2/articles/9764942/versions/2) returned no license value. Clarify annotation and original case rights, tokenizer terms and required attribution before a local trial. No weights loaded or speed estimates inferred.
- [Microsoft BiomedBERT abstracts and full text](https://huggingface.co/microsoft/BiomedNLP-BiomedBERT-base-uncased-abstract-fulltext/tree/e1354b7a3a09615f6aba48dfad4b7a613eef7062). MIT card. PubMed and PMC pretraining, matching uncased domain vocabulary required. Masked language modeling lacks a trained medication head. A fair comparison requires cleared supervised labels, a new frozen plan, subword alignment tests and separate resource measurements. No external biomedical encoder performance claim.

## Observed hardware and reproducibility

Linux x86-64, AMD EPYC 9V45, two CPU quota, 8 GiB memory limit, Node 22.24.0, Python 3.12.14, Chromium 156.0.8078.79, Playwright 1.62. No GPU. JS rows use separate processes, one warmup pass then five passes of 384 short lines, timing prediction only. Peak RSS includes runner initialization, shared fixtures and model setup even for rules. Qwen measures 48 serial calls including grammar construction and excluding initial load. Values describe this host only. Worker start, OCR, human latency, sustained mobile performance and minimum hardware are unmeasured.

| Method | Median / p95 µs | Lines/s | Peak RSS KiB |
|---|---:|---:|---:|
| Strict | 2.3 / 5.4 | 250064 | 60340 |
| Linear | 4.1 / 10.0 | 191424 | 60776 |
| Clauses | 8.6 / 14.4 | 107218 | 61144 |
| Trigram | 10.3 / 23.5 | 78170 | 61444 |
| md-token-1 | 101.7 / 359.6 | 6935 | 69772 |
| Expanded rules | 9.4 / 28.8 | 69158 | 61656 |
| Name agreement | 100.3 / 281.4 | 7916 | 66412 |
| Full agreement | 96.4 / 276.3 | 7856 | 67072 |
| Qwen subset | 1146208 / 2876273 | 0.776 | 693808 |

Standard checks use no model downloads. Optional reproduction below uses a disposable Python environment and official CPU wheel indexes. Review wheels, dependencies and license terms first. The two primary versions are pinned. This is not a hash lock of the entire research environment. Avoid credentials, untrusted paths and concurrent modification. Use a private directory outside the repository and disconnect after acquisition.

```sh
python3.12 -m venv ../md-env
. ../md-env/bin/activate
python -m pip install numpy diskcache jinja2 filelock networkx fsspec typing-extensions sympy setuptools
python -m pip install --no-deps --index-url https://download.pytorch.org/whl/cpu 'torch==2.9.1+cpu'
python -m pip install --no-deps --index-url https://abetlen.github.io/llama-cpp-python/whl/cpu 'llama-cpp-python==0.3.38'
curl --fail --location --proto '=https' --proto-redir '=https' -o ../qwen.gguf https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf
echo '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db  ../qwen.gguf' | sha256sum -c -
python research/phase3/train.py
python research/phase3/generate.py ../qwen.gguf ../repeat.json
python -c "import json; assert json.load(open('../repeat.json'))['outputs']==json.load(open('research/phase3/qwen-trace.json'))['outputs']"
```

No runtime model downloads, tools, chat interface or remote inference fallback. Process separation and restricted source files limit exposure. A native model loader still needs an OS sandbox or disconnected machine for stronger isolation. The scripts themselves do not create one.
