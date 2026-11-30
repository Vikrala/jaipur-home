"""Build a labelled contact sheet and image index from completed Blender shots."""
import json, hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parents[2]
shots = json.loads((ROOT/'model/blender-shots.json').read_text())
ledger = json.loads((ROOT/'model/blender-render-checks.json').read_text())
records = {(r['view'], r['mode']):r for r in ledger['shots'] if 'preview' not in r['out']}
titles = {
    'living':'Living room', 'living-reverse':'TV and puja wall', 'kitchen':'Kitchen',
    'living-counter':'Counter and kitchen transition', 'master':'Master bedroom',
    'master-reverse':'Master wardrobes and dressing', 'bedroom-2':'Bedroom 2',
    'bedroom-3':'Bedroom 3', 'bedroom-3-storage':'Bedroom 3 storage',
    'bath-master':'Master bathroom', 'bath-common':'Common bathroom',
    'store':'Store', 'lobby':'Lift lobby', 'terrace':'Open terrace',
}
try:
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 22)
    small = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 17)
except OSError:
    font=small=ImageFont.load_default()
w,h,gap,header = 480,360,16,110
rows = (len(shots)+3)//4
canvas = Image.new('RGB',(4*w+5*gap,header+rows*h+gap),(241,238,233))
draw=ImageDraw.Draw(canvas)
draw.text((gap,20),'JAIPUR HOME | Blender room views',font=font,fill=(35,33,30))
draw.text((gap,56),'30 November 2026 | Current D-050 model | Illustrative lighting and materials',font=small,fill=(90,85,77))
lines=['# Jaipur Home — Blender images', '', '30 November 2026. Current maintained house geometry through D-050, rendered with Cycles.',
       '', '[Editable Blender model](../model/jaipur-home.blend) · [Contact sheet](blender-contact-sheet.jpg)', '',
       'The packed Blender scene saves before and after each render. Its local `.blend1` is a rolling safety copy. Daylight direction, fixture power and material appearance are illustrative; site dimensions, finishes and engineering remain subject to existing RFIs.', '',
       '| View | Image |', '| --- | --- |']
checks=[]
for index,shot in enumerate(shots):
    key=(shot['view'],shot['mode']); record=records[key]
    path=ROOT/record['out']
    with Image.open(path) as img:
        img.load()
        assert list(img.size)==record['size']
        digest=hashlib.sha256(path.read_bytes()).hexdigest()
        assert digest==record['image_sha256']
        lum=ImageStat.Stat(img.convert('L'))
        assert lum.stddev[0]>4, 'Blank render: '+str(path)
        checks.append(dict(file=record['out'],size=list(img.size),sha256=digest,mean_luma=round(lum.mean[0],1)))
        thumb=img.convert('RGB');thumb.thumbnail((w,310))
        x=gap+(index%4)*(w+gap); y=header+(index//4)*h
        canvas.paste(thumb,(x+(w-thumb.width)//2,y))
        label=titles[shot['view']]+' | '+shot['mode'].capitalize()
        draw.text((x,y+320),label,font=small,fill=(35,33,30))
    lines.append('| '+titles[shot['view']]+' — '+shot['mode']+' | [Open image]('+path.name+') |')
canvas.save(ROOT/'renders/blender-contact-sheet.jpg',quality=92)
(ROOT/'renders/BLENDER-IMAGES.md').write_text('\n'.join(lines)+'\n')
(ROOT/'model/blender-image-checks.json').write_text(json.dumps({'source_glb_sha256':ledger['source_glb_sha256'],'images':checks},indent=2)+'\n')
print('Checked',len(checks),'images; wrote gallery and contact sheet.')
