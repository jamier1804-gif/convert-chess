import json, re

d = json.load(open('/Users/999jammy/convert-chess/content/courses/opposition-key-squares.json'))

sq_re = re.compile(r'\b[a-h][1-8]\b')

def sentences(text):
    # naive sentence splitter on '.' '?' '!' keeping delimiters out
    parts = re.split(r'(?<=[.?!])\s+', text)
    return parts

def extract_key_squares(text):
    squares = set()
    for sent in sentences(text):
        if 'key square' not in sent.lower():
            continue
        low = sent.lower()
        # Pattern A: "key square(s) are LIST" (list may include parenthetical rank annotations) until sentence end
        m = re.search(r'key squares?\s+are\s+(.*)$', sent, re.IGNORECASE)
        if m:
            tail = m.group(1)
            # cut off at first clause that isn't about listing (heuristic: stop at ' — ' em dash followed by explanation, but keep parens)
            # find all squares in tail up to the first '.' delimiter already ensured by sentence split
            for sq in sq_re.findall(tail):
                squares.add(sq)
            continue
        # Pattern B: "key square(s) (LIST)"
        m = re.search(r'key squares?\s*\(([^)]*)\)', sent, re.IGNORECASE)
        if m:
            for sq in sq_re.findall(m.group(1)):
                squares.add(sq)
            continue
        # Pattern C: "off LIST — this pawn's key squares —"
        m = re.search(r'off\s+([a-h][1-8](?:[,\s]+(?:and|or)?\s*[a-h][1-8])*)\s*[—-]\s*this pawn\'?s key squares?\s*[—-]', sent, re.IGNORECASE)
        if m:
            for sq in sq_re.findall(m.group(1)):
                squares.add(sq)
            continue
        # Pattern D: single bare square directly after "key square"
        m = re.search(r'key square\s+([a-h][1-8])\b', sent, re.IGNORECASE)
        if m:
            squares.add(m.group(1))
            continue
    return squares

results = {}
for line in d['lines']:
    for step in line['mainLine']:
        text = step.get('coachText')
        if not text:
            continue
        if 'key square' not in text.lower():
            continue
        sqs = extract_key_squares(text)
        results[(line['id'], step['ply'])] = (sqs, text)

for (lid, ply), (sqs, text) in results.items():
    print(f"{lid} ply{ply}: {sorted(sqs)}")
    if not sqs:
        print("   !! NO SQUARES EXTRACTED, text:", text)
