from pathlib import Path
import json
import pdfplumber
from pypdf import PdfReader
from pypdf.generic import ContentStream
root=Path('.impeccable/review')
mm=72/25.4
results=[]
for key,(w,h) in {'letter':(215.9,279.4),'a4':(210,297),'long':(215.9,330.2),'photo':(101.6,152.4)}.items():
 path=root/f'print-check-{key}.pdf'
 reader=PdfReader(path);assert len(reader.pages)==1
 page=reader.pages[0]
 assert abs(float(page.mediabox.width)/mm-w)<.001
 assert abs(float(page.mediabox.height)/mm-h)<.001
 assert reader.trailer['/Root']['/ViewerPreferences']['/PrintScaling']=='/None'
 with pdfplumber.open(path) as doc:
  p=doc.pages[0]
  rects=sorted((round(r['width']/mm,3),round(r['height']/mm,3)) for r in p.rects)
  assert rects==[(25.4,25.4),(50.8,50.8)],rects
  assert any(abs(line['width']/mm-50)<.001 and line['height']==0 for line in p.lines)
  assert any(abs(line['height']/mm-50)<.001 and line['width']==0 for line in p.lines)
  assert all(c['x0']>=0 and c['x1']<=p.width and c['top']>=0 and c['bottom']<=p.height for c in p.chars)
  text=p.extract_text();assert 'Actual size / 100%' in text and 'Fit to page' in text
 results.append(f'{key}: exact MediaBox, 25.4/50.8 mm squares, horizontal/vertical 50 mm rulers, no clipped text, PrintScaling None')
print('\n'.join(results));(root/'print-check-geometry.json').write_text(json.dumps(results,indent=2))
