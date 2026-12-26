"""Rebuild both editions and package only the game files for delivery."""
from pathlib import Path
import sys, subprocess, zipfile
root=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable,str(root/'build.py')],check=True,cwd=root)
def package(filename,items,base):
    with zipfile.ZipFile(root.parent/filename,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for path in sorted(items):
            if path.is_file() and '__pycache__' not in path.parts and not path.name.startswith('.'):
                z.write(path,path.relative_to(base))
    with zipfile.ZipFile(root.parent/filename,'r') as z:
        assert z.testzip() is None
        print(filename,len(z.namelist()),'files, verified')
deliver=[root/name for name in ['README.md','build.py','Stardust-Railway.html']]
for folder in ['src','design','engine','art','music','fonts','licenses','tests','tools','screenshots']:
    deliver.extend((root/folder).rglob('*'))
package('Stardust-Railway-source.zip',deliver,root.parent)
package('Stardust-Railway-web.zip',(root/'dist').rglob('*'),root/'dist')
