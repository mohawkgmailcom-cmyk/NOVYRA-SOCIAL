from pathlib import Path
from PIL import Image
im=Image.open('resources/icon.png').convert('RGB')
base=Path('android/app/src/main/res')
for density,size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    folder=base/('mipmap-'+density);folder.mkdir(parents=True,exist_ok=True)
    for name in ['ic_launcher.png','ic_launcher_round.png']:
        im.resize((size,size),Image.Resampling.LANCZOS).save(folder/name)
for folder in base.glob('mipmap-anydpi*'):
    for name in ['ic_launcher.xml','ic_launcher_round.xml']:
        f=folder/name
        if f.exists(): f.unlink()
