"""Scope the QA app's CSS to one element (.yqa) so it can live inside YQI's page without touching YQI.

  html / :root / body  -> the .yqa element (classes and :not() on them move onto .yqa)
  :root[data-theme=x]  -> .yqa[data-theme=x] (YQI's theme attribute is copied onto .yqa)
  everything else      -> '.yqa <selector>'
  @keyframes names     -> 'qa-<name>' (keyframes are global)
  @page, loading-screen rules -> dropped
"""
import re

R = ".yqa"

def _skip_str(s, i):
    q = s[i]; i += 1
    while i < len(s) and s[i] != q:
        i += 2 if s[i] == "\\" else 1
    return i + 1

def _match(s, i):  # s[i] == '{' -> index after the matching '}'
    d = 0
    while i < len(s):
        c = s[i]
        if c in "\"'": i = _skip_str(s, i); continue
        if s.startswith("/*", i): i = s.find("*/", i + 2) + 2; continue
        if c == "{": d += 1
        elif c == "}":
            d -= 1
            if d == 0: return i + 1
        i += 1
    raise ValueError("unbalanced css")

def parse(s):
    out, i, n = [], 0, len(s)
    while i < n:
        c = s[i]
        if c.isspace(): i += 1; continue
        if s.startswith("/*", i): i = s.find("*/", i + 2) + 2; continue
        j = i
        while j < n and s[j] not in "{;}":
            if s[j] in "\"'": j = _skip_str(s, j); continue
            if s.startswith("/*", j): j = s.find("*/", j + 2) + 2; continue
            j += 1
        pre = s[i:j].strip()
        if j >= n or s[j] == "}": i = j + 1; continue
        if s[j] == ";": out.append(("stmt", pre)); i = j + 1; continue
        k = _match(s, j); body = s[j + 1:k - 1]
        if re.match(r"@(media|supports|container|layer)\b", pre): out.append(("group", pre, parse(body)))
        else: out.append(("rule", pre, body))
        i = k
    return out

def split_top(sel):
    parts, d, cur, i = [], 0, "", 0
    while i < len(sel):
        c = sel[i]
        if c in "\"'":
            j = _skip_str(sel, i); cur += sel[i:j]; i = j; continue
        if c in "([": d += 1
        elif c in ")]": d -= 1
        if c == "," and d == 0: parts.append(cur); cur = ""
        else: cur += c
        i += 1
    parts.append(cur)
    return [p.strip() for p in parts if p.strip()]

QUAL = r"(?:\[[^\]]*\]|:not\((?:[^()]|\([^()]*\))*\)|\.[\w-]+|::?[\w-]+(?:\([^)]*\))?)*"

def map_one(sel):
    root_attr, qa_q = "", ""
    m = re.match(r"(html|:root)(" + QUAL + r")", sel)
    if m and (len(sel) == m.end() or not re.match(r"[\w-]", sel[m.end():m.end() + 1])):
        quals = m.group(2); rest = sel[m.end():]
        for q in re.findall(r"\[[^\]]*\]|:not\((?:[^()]|\([^()]*\))*\)|\.[\w-]+|::?[\w-]+(?:\([^)]*\))?", quals):
            if q.startswith("[data-theme"): root_attr += q
            elif q.startswith("::"): return None            # html::before loading screen
            elif q == ":not(.rdy)" or q == ".rdy": return None
            elif q.startswith(":root"): pass
            else: qa_q += q
        sel = rest.lstrip() if rest[:1] in (" ", ">", "") else rest
        if sel.startswith(">"): sel = sel[1:].lstrip()
        m2 = re.match(r"body(" + QUAL + r")", sel)
        if m2 and not re.match(r"[\w-]", sel[m2.end():m2.end() + 1]):
            qa_q += m2.group(1); sel = sel[m2.end():].lstrip()
            if sel.startswith(">"): sel = sel[1:].lstrip()
    else:
        m2 = re.match(r"body(" + QUAL + r")", sel)
        if m2 and not re.match(r"[\w-]", sel[m2.end():m2.end() + 1]):
            qa_q += m2.group(1); sel = sel[m2.end():].lstrip()
            if sel.startswith(">"): sel = sel[1:].lstrip()
    if sel in ("*",) and not qa_q and not root_attr: return R + "," + R + " *"
    head = R + root_attr + qa_q
    return head + (" " + sel if sel else "")

def map_sel(pre):
    out = []
    for p in split_top(pre):
        x = map_one(p)
        if x: out.append(x)
    return ",".join(out)

def build(css, kf):
    out = []
    for node in css:
        if node[0] == "stmt":
            if node[1].startswith("@import"): continue
            out.append(node[1] + ";")
        elif node[0] == "group":
            inner = build(node[2], kf)
            if inner: out.append(node[1] + "{" + inner + "}")
        else:
            pre, body = node[1], node[2]
            if pre.startswith("@page") or pre.startswith("@font-face"): continue
            mk = re.match(r"@(-webkit-)?keyframes\s+([\w-]+)", pre)
            if mk: out.append("@%skeyframes qa-%s{%s}" % (mk.group(1) or "", mk.group(2), body)); continue
            if pre.startswith("@"): continue
            sel = map_sel(pre)
            if not sel: continue
            out.append(sel + "{" + rename_anim(body, kf) + "}")
    return "".join(out)

def rename_anim(body, kf):
    def fix(m):
        v = m.group(2)
        v = re.sub(r"(?<![\w-])(" + "|".join(map(re.escape, kf)) + r")(?![\w-])", r"qa-\1", v) if kf else v
        return m.group(1) + v
    return re.sub(r"(animation(?:-name)?\s*:)([^;}]*)", fix, body)

def scope(css_text):
    css_text = re.sub(r"/\*[\s\S]*?\*/", "", css_text)
    tree = parse(css_text)
    kf = sorted(set(re.findall(r"@(?:-webkit-)?keyframes\s+([\w-]+)", css_text)), key=len, reverse=True)
    return build(tree, kf), kf
