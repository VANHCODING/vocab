"""Create the standalone LexiUp page using only the Python standard library."""
import base64
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'


def read(path):
    return (SRC / path).read_text(encoding='utf-8').strip()


def js(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def vocabulary():
    data = json.loads((ROOT / 'data/vocabulary-export.json').read_text(encoding='utf-8'))
    topics = data['topics']
    by_name = {name: code for code, name in topics.items()}
    rows, ids, names = [], set(), set()
    counts, selected = Counter(), Counter()
    for w in data['entries']:
        meta = w['metadata']
        key = meta['id']
        assert key not in ids and w['word'].casefold() not in names, key
        ids.add(key)
        names.add(w['word'].casefold())
        assert w['level'] in ('B1', 'B2', 'C1')
        assert meta['reviewed'] and not meta['qualityIssues'], key
        counts[w['level']] += 1
        ielts = bool(meta.get('ieltsSelection'))
        if ielts:
            selected[w['level']] += 1

        def fields(item, info):
            fields = {k: item[k] for k in ('ipa','pos','meaningVi','definitionEn','example','exampleVi')}
            assert all(fields.values()), key
            fields['topic'] = by_name[item['topic']]
            fields['collocations'] = [c for c in item['collocations'] if c.strip().casefold() != w['word'].casefold()]
            fields['extra'] = [ex for ex in info.get('examples', []) if ex['en'] != item['example']]
            fields['usageNote'] = info.get('usageNote', '')
            fields['paraphrase'] = info.get('paraphrase', '')
            fields['wordFamily'] = item.get('wordFamily')
            return fields

        base = fields(w, meta)
        profile = meta.get('ielts')
        delta = None
        if ielts and profile:
            delta = {k:v for k,v in fields(profile, profile).items() if v != base[k]}
        rows.append([key,w['word'],w['level'],ielts,meta.get('priority',2),*base.values(),delta])
    assert counts == data['counts']['libraryByLevel'] and selected == data['counts']['ieltsByLevel']
    assert len(rows) == data['counts']['library'] and sum(selected.values()) == data['counts']['ielts']
    print(len(rows), 'words,', len(topics), 'topics,', sum(selected.values()), 'IELTS')
    return f'const TOPICS = {js(topics)}, FIELDS = {js(list(base))}, ROWS = {js(rows)};'


def build():
    css = read('style.css')
    for name in ('latin','vi'):
        css = css.replace('@@'+name, base64.b64encode((SRC / (name+'.woff2')).read_bytes()).decode())
    modules = ['words', 'storage', 'audio', 'icons', 'placement', 'app', 'study', 'settings']
    scripts = '\n\n'.join(read(name+'.js') for name in modules)
    page = (read('template.html').replace('@@styles', css).replace('@@license',read('OFL.txt'))
            .replace('@@scene',read('scene.svg')).replace('@@code',scripts).replace('@@data',vocabulary()))
    assert '@@' not in page
    target = ROOT / 'index.html'
    target.write_text(page+'\n',encoding='utf-8',newline='\n')
    print('index.html',target.stat().st_size,'bytes')


if __name__ == '__main__':
    build()
