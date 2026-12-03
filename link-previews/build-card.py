from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
source = ROOT/'my-journey/assets/ncaa-celebration-original.jpg'
target = ROOT/'assets/social/du-airlines-preview-v1.jpg'
font_dir = Path('/usr/share/fonts/truetype/dejavu')
def font(file, size):
    return ImageFont.truetype(str(font_dir/file), size)

im = Image.new('RGB',(1200,630),'#0f271c')
with Image.open(source) as original:
    photo = ImageOps.fit(ImageOps.exif_transpose(original).convert('RGB'),(600,630),method=Image.Resampling.LANCZOS,centering=(0.51,0.35))
im.paste(photo,(600,0))
d = ImageDraw.Draw(im)
gold, cream, soft = '#c7a25a','#f3efe4','#dcc38c'
d.rectangle((596,0,599,629),fill=gold)
d.rectangle((42,42,44,588),fill=gold)

def line(text, y, f, color, x=66):
    box=d.textbbox((x,y),text,font=f)
    assert box[2] <= 580, (text,box)
    d.text((x,y),text,font=f,fill=color)

line('DU AIRLINES ELITE ACADEMY',55,font('DejaVuSans-Bold.ttf',20),gold)
for y,txt,color,face in [(118,'World-class',cream,'DejaVuSerif.ttf'),(180,'experience.',cream,'DejaVuSerif.ttf'),(251,'Elite athlete',soft,'DejaVuSerif-Italic.ttf'),(313,'development.',soft,'DejaVuSerif-Italic.ttf')]:
    line(txt,y,font(face,49),color)
d.line((66,397,548,397),fill=gold,width=1)
for y,txt in [(417,'2× NCAA Division I Champion'),(454,'World Indoor Championships Finalist'),(491,'African Senior Championships Silver Medalist')]:
    line(txt,y,font('DejaVuSans.ttf',20),cream)
line('ATHLETES  ·  SCHOOLS  ·  CLUBS',559,font('DejaVuSans-Bold.ttf',17),gold)
target.parent.mkdir(parents=True,exist_ok=True)
im.save(target,'JPEG',quality=88,optimize=True,progressive=False)
with Image.open(target) as result:
    assert result.size == (1200,630) and result.format == 'JPEG'
    result.verify()
assert target.stat().st_size < 500_000
print(f'Generated {target}: {target.stat().st_size} bytes, 1200 x 630 JPEG')
