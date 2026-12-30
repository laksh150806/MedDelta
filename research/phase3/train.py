"""CPU training on fictional development rows only. No external code or weights loaded."""
from pathlib import Path
import hashlib, json, re, random, sys
import torch
from torch import nn

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT/'dist/hybrid/token-model.json'
SEED = 730
torch.set_num_threads(1)
torch.manual_seed(SEED)
torch.use_deterministic_algorithms(True)
rng = random.Random(SEED)
training = []
hashes = {}
for directory in ['research/nlp/v1','research/phase3/challenge']:
    path = ROOT/directory/'development.jsonl'
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if digest != json.loads((path.parent/'manifest.json').read_text())['files'][path.name]:
        raise ValueError('Training data drift')
    hashes[directory]=digest
    training.extend(json.loads(row) for row in data.splitlines())

def tokenize(text):
    return list(re.finditer(r"[A-Za-z]+(?:[-'][A-Za-z]+)*|[0-9]+(?:\.[0-9]+)?|[^\s]",text))

def key(token):
    return '#num' if token[0].isdigit() else token.lower()

samples=[]
for row in training:
    tags=[]
    tokens=tokenize(row['text'])
    for token in tokens:
        label='O'
        for fields in row['gold']:
            for field,span in fields.items():
                if span['start']<=token.start() and token.end()<=span['end']:
                    role='action:'+span['value'] if field=='action' else field
                    label=('B-' if span['start']==token.start() else 'I-')+role
        tags.append(label)
    samples.append(([key(t[0]) for t in tokens],tags))
vocab=['#pad','#unk']+sorted({w for words,_ in samples for w in words})
labels=sorted({t for _,tags in samples for t in tags})
width=32
limit=48
class Tagger(nn.Module):
    def __init__(self):
        super().__init__()
        self.word=nn.Embedding(len(vocab),width)
        self.position=nn.Embedding(limit,width)
        self.block=nn.TransformerEncoderLayer(width,2,64,dropout=0.,batch_first=True)
        self.head=nn.Linear(width,len(labels))

    def forward(self,x):
        h=self.word(x)+0.35*self.position(torch.arange(x.size(1)))
        return self.head(self.block(h,src_key_padding_mask=x.eq(0)))

model=Tagger()
optimizer=torch.optim.AdamW(model.parameters(),lr=0.006)
loss_fn=nn.CrossEntropyLoss(ignore_index=-1)
for epoch in range(40):
    rng.shuffle(samples)
    for i in range(0,len(samples),32):
        batch=samples[i:i+32]
        length=max(len(tokens) for tokens,_ in batch)
        x=[]; y=[]
        for tokens,tags in batch:
            # Replace names with unknown tokens to discourage memorization.
            ids=[1 if 'name' in tag and rng.random()<.65 else vocab.index(w) for w,tag in zip(tokens,tags)]
            x.append(ids+[0]*(length-len(ids)))
            y.append([labels.index(t) for t in tags]+[-1]*(length-len(ids)))
        optimizer.zero_grad()
        logits=model(torch.tensor(x))
        loss=loss_fn(logits.transpose(1,2),torch.tensor(y))
        loss.backward()
        optimizer.step()

model.eval()
weights={k:[round(v,7) for v in tensor.flatten().tolist()] for k,tensor in model.state_dict().items()}
payload=dict(version='md-token-1',seed=SEED,training=hashes,vocab=vocab,labels=labels,weights=weights)
blob=(json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n').encode()
if '--write' in sys.argv: OUT.write_bytes(blob)
elif OUT.read_bytes()!=blob: raise ValueError('Model differs from the checked-in artifact')
print(len(samples),'development lines',sum(map(len,weights.values())),'parameters',len(blob),'bytes',hashlib.sha256(blob).hexdigest())
with torch.no_grad():
    for text in ['Stop Norevo.', 'Do not stop Zelve; hold Norevo.', 'Start Testora 10 mg daily.']:
        ids=[vocab.index(key(t[0])) if key(t[0]) in vocab else 1 for t in tokenize(text)]
        print(text,[labels[i] for i in model(torch.tensor([ids]))[0].argmax(-1)])
