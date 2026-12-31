"""Linux trusted, synthetic replay only. Run with -I and an empty environment."""
import ctypes as c
import errno
import hashlib
from importlib.metadata import version
import os
from pathlib import Path
import runpy
import shutil
import sys
import tempfile

root=Path(__file__).resolve().parents[1]
mode=sys.argv[1:]
if not sys.flags.isolated or mode not in (['fixtures'],['historical'],['candidate'],['compare']):
    raise SystemExit('Use isolated Python -I and fixtures, historical or candidate')
compare=mode==['compare']
if compare: mode=['candidate']
def restrict():
    sec=c.CDLL('libseccomp.so.2')
    sec.seccomp_init.restype=c.c_void_p
    ctx=c.c_void_p(sec.seccomp_init(0x7fff0000))
    if not ctx.value:
        raise RuntimeError('seccomp unavailable')
    for name in ['socket','connect','socketpair','accept','accept4','execve','execveat','io_uring_setup']:
        number=sec.seccomp_syscall_resolve_name(name.encode())
        if number<0 or sec.seccomp_rule_add(ctx,0x50000|errno.EPERM,number,0):
            raise RuntimeError('seccomp rule unavailable')
    if sec.seccomp_load(ctx):
        raise RuntimeError('seccomp failed')
    sec.seccomp_release(ctx)

def copy(path):
    dest=Path(path)
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(root/path,dest)

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

with tempfile.TemporaryDirectory() as tmp:
    os.chdir(tmp)
    os.environ.clear()
    os.environ.update(HOME=tmp,TMPDIR=tmp,OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
    restrict()
    import socket
    try:
        socket.socket()
    except PermissionError:
        pass
    else:
        raise RuntimeError('Network isolation missing')
    if mode==['fixtures']:
        if version('Pillow')!='13.0.0' or version('reportlab')!='4.4.9':
            raise RuntimeError('Fixture dependencies differ')
        for script in ['scripts/generate_pdf_fixtures.py','scripts/generate_ocr_fixtures.py']:
            copy(script)
            runpy.run_path(str(Path(script).absolute()),run_name='__main__')
        for file in sorted(Path('.').glob('**/*')):
            if file.is_file() and file.suffix in {'.png','.jpg','.pdf','.webp'}:
                print(file,'matches' if digest(file)==digest(root/file) else 'differs')
    else:
        expected='2.16.0+cpu' if mode==['candidate'] else '2.9.1+cpu'
        if version('torch')!=expected:
            raise RuntimeError('Unexpected torch version')
        script='research/phase3/train.py'
        for folder in ['research/nlp/v1','research/phase3/challenge']:
            for name in ['development.jsonl','manifest.json']:
                copy(folder+'/'+name)
        artifact=Path('dist/hybrid/token-model.json')
        copy(script)
        artifact.parent.mkdir(parents=True)
        sys.argv=[script,'--write']
        runpy.run_path(str(Path(script).absolute()),run_name='__main__')
        same=digest(artifact)==digest(root/artifact)
        print(expected,digest(artifact),'matches' if same else 'differs')
        if compare:
            if digest(artifact)!='2c1d76ef1cda01b8e64ae2f5c0214bb76fe70be98920eaa3c8f3dfdeabebb6b2':
                raise RuntimeError('Unexpected comparison model')
            # Caller supplies a private temporary file descriptor. No repository write.
            with os.fdopen(3,'wb') as target:
                target.write(artifact.read_bytes())
        elif not same:
            raise SystemExit(1)
