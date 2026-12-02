import json, re, sys, pathlib, unicodedata
import fitz
root=pathlib.Path(sys.argv[1])
cases=json.loads((root/'manifest.json').read_text(encoding='utf-8'))
def norm(s):
    return re.sub(r'\s+', '', unicodedata.normalize('NFKC',s))
def analyze(file,case,candidate):
    with fitz.open(file) as doc:
        pages=[p.get_text() for p in doc]
        joined=norm(''.join(pages))
        errors=[]
        for p in doc:
            if abs(p.rect.width-595.28)>1.5 or abs(p.rect.height-841.89)>1.5:
                errors.append('not A4')
        if norm(case['footer']) not in joined: errors.append('missing footer')
        if joined.count(norm(case['footer']))!=1: errors.append('duplicate footer')
        if candidate and any(x in joined for x in ['about:blank','data:text/html','Aproveitamento','Pontuaçãoextra:']):
            errors.append('unexpected print header or removed field')
        # Match the first cell's index and activity name, even when a long name wraps.
        rowpages=[]
        for row in case['rows']:
            needle=norm(row[0]+row[1])
            matched=[i for i,p in enumerate(pages) if needle in norm(p)]
            if len(matched)!=1: errors.append('missing/duplicate activity '+row[0]); continue
            idx=matched[0]
            rowpages.append(idx)
            # Dates, points, status and adjusted note must be present on the same page.
            for field in row[2:]:
                if field is not None and norm(field) not in norm(pages[idx]):
                    errors.append('missing row field '+row[0]+': '+field)
        if candidate:
            if norm(case['student']) not in joined: errors.append('missing student')
            if norm('Turma '+case['turma']+' · '+str(case['term'])+'º trimestre · AEP') not in joined: errors.append('missing student metadata')
            if norm(case['metrics'][-1]) not in joined: errors.append('missing grade summary')
            if len(rowpages)==len(case['rows']) and rowpages!=sorted(rowpages): errors.append('order changed')
            if case['activities']:
                if not rowpages or rowpages[-1]!=len(pages)-1: errors.append('orphan footer')
                for i in range(len(pages)):
                    if i not in rowpages: errors.append('page without activity '+str(i+1))
                    for label in ['Atividade','Data','Prazo','Entrega','Situação','Pontuação']:
                        if norm(label) not in norm(pages[i]): errors.append('missing repeated header '+str(i+1)+' '+label)
            elif len(pages)!=1: errors.append('empty report spans pages')
        return {'pages':len(pages),'rowsPerPage':[rowpages.count(i) for i in range(len(pages))],'errors':errors}
results=[]
for case in cases:
    file=root/('native-'+case['id']+'.pdf')
    if file.exists(): results.append({'id':'native-'+case['id'],'candidate':analyze(file,case,True)})
assert len(results)==5
native=json.loads((root/'native-results.json').read_text(encoding='utf-8'))
ui=[r for r in native if r.get('mode')=='ui-save']
assert len(ui)==3
for r in ui:
    case=dict(next(c for c in cases if c['id']==r['id']))
    case['footer']=r['footer']
    results.append({'id':'native-ui-'+r['id'],'candidate':analyze(root/('native-ui-'+r['id']+'.pdf'),case,True)})
(root/'native-pdf-checks.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(results,ensure_ascii=False))
assert all(not r['candidate']['errors'] for r in results)
