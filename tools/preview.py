import json
import re
import sys


def body(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out, i = [], 0
    for m in re.finditer(r"@-moz-document[^{]*\{", css):
        if m.start() < i:
            continue
        depth, j = 1, m.end()
        while depth:
            depth += {"{": 1, "}": -1}.get(css[j], 0)
            j += 1
        out.append(css[m.end():j - 1])
        i = j
    return "\n".join(out) if out else css


if sys.argv[1] == "--remove":
    css = None
else:
    with open(sys.argv[1], encoding="utf-8") as f:
        css = body(f.read())

print("""(() => {
  const css = %s;
  const docs = [];
  const walk = (d) => { docs.push(d); for (const f of d.querySelectorAll("iframe")) { try { if (f.contentDocument) walk(f.contentDocument); } catch {} } };
  walk(document);
  for (const d of docs) {
    d.getElementById("userstyles-preview")?.remove();
    if (css === null) continue;
    const s = d.createElement("style");
    s.id = "userstyles-preview";
    s.textContent = css;
    (d.head || d.documentElement).appendChild(s);
  }
  return JSON.stringify({ documents: docs.length, applied: css !== null });
})()""" % json.dumps(css))
