#!/usr/bin/env python3
"""Собирает страницы на дополнительных языках из русских/английских исходников.
Запуск из корня сайта:  python3 i18n/build.py
Переводы: i18n/<язык>.json (home - ключ русский текст, pages - ключ английский текст).
После любой правки основных страниц запустить снова; недостающие переводы будут перечислены."""
import re,glob,json,os,shutil,html as H
from urllib.parse import urljoin
from bs4 import BeautifulSoup as B, Comment
SITE='https://asia-people.com'
L={'ko':('ko','ko_KR','Noto+Serif+KR'),'zh':('zh-CN','zh_CN','Noto+Serif+SC'),'zh-tw':('zh-TW','zh_TW','Noto+Serif+TC'),'ja':('ja','ja_JP','Noto+Serif+JP'),'th':('th','th_TH','Noto+Serif+Thai'),'hi':('hi','hi_IN','Noto+Serif+Devanagari'),'id':('id','id_ID',None),'ms':('ms','ms_MY',None),
   'kk':('kk','kk_KZ',None),'fr':('fr','fr_FR',None),'de':('de','de_DE',None),'es':('es','es_ES',None),'ar':('ar','ar_AR','Noto+Naskh+Arabic')}
CYR=re.compile('[А-Яа-яЁё]'); norm=lambda s:re.sub(r'\s+',' ',s.strip()); J=json.JSONDecoder()
src=['index.html']+sorted(f for f in glob.glob('*/**/index.html',recursive=True) if f.split('/')[0] not in L)
pathof=lambda f:'/'+f[:-len('index.html')]
pages={pathof(f) for f in src}; missing=set()

def hl(p):
    o=f'<link rel="alternate" hreflang="x-default" href="{SITE}{p}">'
    return '<!--hl-->'+o+''.join(f'<link rel="alternate" hreflang="{v[0]}" href="{SITE}/{l}{p}">' for l,v in L.items())+'<!--/hl-->'

def prep(f):
    """один раз вставляет в исходник меню языков и ссылки hreflang"""
    s=open(f).read(); p=pathof(f)
    s=re.sub(r'<html lang="ru"(?! data-path)',f'<html lang="ru" data-path="{p}"',s,1)
    s=re.sub(r'<div class="lang" role="group" aria-label="Language">.*?</div>','<div class="lsw"></div><script>APL.menu()</script>',s,1,re.S)
    s=s.replace('document.querySelectorAll(".lang button")','document.querySelectorAll("[data-lang]")')
    s=s.replace("document.querySelectorAll('.lang button')","document.querySelectorAll('[data-lang]')")
    s=re.sub(r'<!--hl-->.*?<!--/hl-->\n?','',s,flags=re.S)
    s=s.replace('<link rel="canonical"',hl(p)+'\n<link rel="canonical"',1)
    if '/lang.js' not in s: s=s.replace('</head>','<link rel="stylesheet" href="/lang.css">\n<script src="/lang.js"></script>\n</head>',1)
    if 'src="/cur.js"' not in s: s=s.replace('<script src="/lang.js"></script>','<script src="/lang.js"></script>\n<script src="/cur.js"></script>',1)
    if 'class="csw"' not in s: s=s.replace('<div class="lsw"></div>','<div class="csw"></div><script>APC.menu()</script><div class="lsw"></div>',1)
    open(f,'w').write(s)

def build(f,l):
    T=json.load(open(f'i18n/{l}.json'))
    if l=='ar':  # адрес внутри арабского текста читается слева направо
        fix=lambda v:re.sub(r'50 Đỗ Huy Uyển, An Hải',lambda m:'\u2066'+m[0]+'\u2069',v).replace('→ ','→ ')
        T={a:{k:fix(v) for k,v in b.items()} for a,b in T.items()}
    p=pathof(f); raw=open(f).read(); tag,og,font=L[l]; X=T['tpl']; M=T['meta']; home=f=='index.html'
    def h(k):
        if k in T['home']: return T['home'][k]
        missing.add((l,k)); return k
    def s(en):
        P=T['pages']
        if en in P: return P[en]
        m=re.match(r'^Lookbook · (.+)$',en)
        if m: return X['x0']+' · '+(X['x8'] if m[1]=='All three' else s(m[1]))
        m=re.match(r'^Lookbook: (.+) · (\d+) photos( →)?$',en)
        if m: return X['x0']+': '+(X['x8'] if m[1]=='All three' else s(m[1]))+' · '+X['x1'].format(n=m[2])+((' ←' if l=='ar' else m[3]) if m[3] else '')
        m=re.match(r'^(Colourway|Look) (\d+)$',en)
        if m: return X['x2' if m[1]=='Colourway' else 'x3'].format(n=m[2])
        m=re.match(r'^Full set: (<b>.*?</b>)( <s>.*?</s>)?( · set discount)?$',en)
        if m: return X['x4']+': '+m[1]+(m[2] or '')+(' · '+X['x5'] if m[3] else '')
        m=re.match(r'^(.+) Kimono, top and shorts: the full set is ([\d,]+ ₫), a set discount\.$',en)
        if m: return (X['x7'] if m[1].startswith('All three') else s(m[1]))+' '+X['x6'].format(p=m[2])
        missing.add((l,en)); return en
    d=B(raw,'html.parser'); root=d.html
    root['lang']=tag; root['data-sl']=l
    if l=='ar': root['dir']='rtl'
    if root.has_attr('data-l'): root['data-l']=l
    for e in d.find_all(attrs={'data-t':'en'}):
        new=s(e.decode_contents().strip())
        for o in('ru','vi'):
            x=(e.find_previous_sibling if o=='ru' else e.find_next_sibling)(attrs={'data-t':o})
            if x: x.decompose()
        e.clear(); e.append(B(new,'html.parser')); del e['data-t']
    if home:
        seo=d.select_one('.seo-about'); seo.clear()
        for t in list(d.body.find_all(string=True)):
            if isinstance(t,Comment) or t.parent.name in('script','style') or not CYR.search(t): continue
            k=norm(t); t.replace_with(re.match(r'\s*',t)[0]+h(k)+re.search(r'\s*$',t)[0])
        for e in d.body.find_all(True):
            for a in('alt','aria-label'):
                if CYR.search(e.get(a,'')): e[a]=h(norm(e[a]))
    if l=='ar':
        for t in list(d.body.find_all(string=True)):
            if isinstance(t,Comment) or t.parent.name in('script','style') or '\u2066' in t: continue
            n=re.sub(r'\+84[\d ]*\d|50 Đỗ Huy Uyển, An Hải(, Đà Nẵng)?',lambda m:'\u2066'+m[0]+'\u2069',t)
            if n!=t: t.replace_with(n)
    if home: seo.append(B(f'<p>{M["m2"]}</p>','html.parser'))
    title=M['m0'] if home else d.h1.get_text(' ',strip=True)+' | Asia People, '+M['m3']
    lead=None if home else (d.select_one('.lead') or d.select_one('.sub'))
    desc=M['m1'] if home else lead.get_text(' ',strip=True)
    d.title.string=title
    url=f'{SITE}/{l}{p}'
    for sel,v in(('meta[name=description]',desc),('meta[property="og:title"]',title),('meta[property="og:description"]',desc),('meta[property="og:url"]',url),('meta[property="og:locale"]',og)):
        for e in d.select(sel): e['content']=v
    for e in d.select('meta[property="og:locale:alternate"]'): e.decompose()
    d.select_one('link[rel=canonical]')['href']=url
    if not home:
        for e in d.body.find_all('img'):
            if e.get('alt'): e['alt']=d.h1.get_text(' ',strip=True)+' · Asia People, '+M['m3']
    for e in d.select('script[type="application/ld+json"]'):
        j=json.loads(e.string); j=j if isinstance(j,list) else [j]
        keep=[x for x in j if x.get('@type')=='ClothingStore']
        for x in keep:
            x['description']=M['m1']
        if keep: e.string=json.dumps(keep,ensure_ascii=False)
        else: e.decompose()
    for e in d.find_all(True):
        for a in('href','src','poster'):
            v=e.get(a)
            if not v or re.match(r'^(https?:|mailto:|tel:|#|data:)',v): continue
            v=urljoin(p,v); q=v.split('#')[0]
            if a=='href' and e.name=='a' and q in pages: v=f'/{l}'+v
            e[a]=v
    o=str(d)
    o=o.replace('rel="stylesheet" href="/lang.css"','rel="stylesheet" href="/lang.css"',1)
    if font: o=o.replace('</head>',f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={font}:wght@700&display=swap">\n</head>',1)
    if home:
        i=o.index('var D = ')+8; D,n=J.raw_decode(o[i:]); o=o[:i]+json.dumps({k:[v] for k,v in T['home'].items()},ensure_ascii=False)+o[i+n:]
        i=o.index('var P = ')+8; P,n=J.raw_decode(o[i:])
        for x in P:
            for k in('name','fab','desc'): h(x[k])
            for c in x['cols']:
                h(c['n']); c['t']=urljoin('/',c['t']); c['i']=[urljoin('/',u) for u in c['i']]
        js=o[i+n:]
        for k in re.findall(r"'((?:[^'\\\n])*[А-Яа-яЁё](?:[^'\\\n])*)'",js): h(norm(k))
        o=o[:i]+json.dumps(P,ensure_ascii=False)+js
        def sub(a,b):
            nonlocal o
            assert a in o,a; o=o.replace(a,b)
        sub("LANGS = ['ru', 'en', 'vi'], lang = 'ru'",f"LANGS = ['{l}'], lang = '{l}'")
        sub("e[lang === 'en' ? 0 : 1]","e[0]"); sub("LANGS.indexOf(l) >= 0 ? l : 'ru'",f"'{l}'")
        sub("document.documentElement.lang = lang;",'')
        if l=='ar': sub("if (I18N.lang() !== 'ru') return tr('расцветок');","if (I18N.lang() !== 'ru') return n > 10 ? 'لون' : tr('расцветок');")
    else:
        a='const L=["ru","en","vi"]'; assert a in o,f
        o=o.replace(a,f'const L=["{l}"]').replace('if(!L.includes(l))l="ru";root.dataset.l=l;root.lang=l;',f'l="{l}";')
    left=[norm(t) for t in B(o,'html.parser').body.find_all(string=True) if not isinstance(t,Comment) and t.parent.name not in('script','style') and CYR.search(t)]
    for t in (left if l!='kk' else []): missing.add((l,'RU LEFT: '+t[:80]))
    out=f'{l}/{f}'; os.makedirs(os.path.dirname(out),exist_ok=True); open(out,'w').write(o)

for f in src: prep(f)
for l in L:
    shutil.rmtree(l,ignore_errors=True)
    for f in src: build(f,l)
m=open('sitemap.xml').read(); m=re.sub(r'<!--langs-->.*?<!--/langs-->\n?','',m,flags=re.S)
add='<!--langs-->\n'+'\n'.join(f'<url><loc>{SITE}/{l}{p}</loc></url>' for l in L for p in sorted(pages))+'\n<!--/langs-->\n'
open('sitemap.xml','w').write(m.replace('</urlset>',add+'</urlset>'))
print('страниц:',len(src)*len(L)); print('нет перевода:',sorted(missing) if missing else 'всё переведено')
