import { stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const tt = (w) => `\\texttt{${w}}`;

// Brute-force string helpers, fine for the short strings used here.
const distinct = (s) => { const set = new Set(); for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= s.length; j++) set.add(s.slice(i, j)); return set.size; };
const lcp = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
const suffixes = (s) => Array.from({ length: s.length }, (_, i) => ({ i: i + 1, suf: s.slice(i) })).sort((x, y) => (x.suf < y.suf ? -1 : 1));
const lcps = (sorted) => sorted.slice(1).map((x, k) => lcp(sorted[k].suf, x.suf));
// longest proper border of the whole string
const border = (s) => { for (let k = s.length - 1; k > 0; k--) if (s.slice(0, k) === s.slice(s.length - k)) return k; return 0; };
const period = (s) => { for (let p = 1; p <= s.length; p++) { let ok = true; for (let i = 0; i + p < s.length; i++) if (s[i] !== s[i + p]) { ok = false; break; } if (ok) return p; } return s.length; };
const palindromes = (s) => { const set = new Set(); for (let c = 0; c < 2 * s.length - 1; c++) { let l = c >> 1, r = l + (c & 1); while (l >= 0 && r < s.length && s[l] === s[r]) { set.add(s.slice(l, r + 1)); l--; r++; } } return set.size; };
// the suffix tree of s, counted as the substrings of s that are followed by two different
// symbols (its internal nodes, with the empty string as the root) plus one leaf per suffix
function suffixTreeNodes(s) {
  const next = new Map();
  for (let i = 0; i <= s.length; i++) for (let j = i; j < s.length; j++) {
    const w = s.slice(i, j);
    if (!next.has(w)) next.set(w, new Set());
    next.get(w).add(s[j]);
  }
  let internal = 0;
  for (const set of next.values()) if (set.size >= 2) internal++;
  return internal + s.length;
}

export default {
  id: "strings",
  name: "String structures",
  short: "Strings",
  area: "ds",
  blurb: "Tries, suffix trees and suffix arrays, the LCP array, and the borders behind Knuth–Morris–Pratt matching.",
  seeAlso: ["rangequeries", "hashing", "searchtrees"],
  learn: {
    intro: T`A **string** is a sequence of symbols from an alphabet, such as the letters $${tt("a")}$ to $${tt("z")}$, or the bits $0$ and $1$. A string of length $n$ is written $s = s_1s_2\cdots s_n$. A **substring** is a contiguous piece $s_i\cdots s_j$, a **prefix** is a substring that starts at the first symbol, and a **suffix** is one that ends at the last. For example, $${tt("banana")}$ has the prefix $${tt("ban")}$, the suffix $${tt("ana")}$, and the substring $${tt("nan")}$, which is neither.

    Every substring is a prefix of some suffix. The substring $${tt("nan")}$ is the start of the suffix $${tt("nana")}$, for instance. So a structure that can search the prefixes of all $n$ suffixes at once can find any pattern in the text, in time that depends on the length of the pattern rather than the length of the text.

    The basic tool is a **trie**. It's a tree whose edges are labelled with symbols, storing a set of words so that each word is spelled out along the path from the root to a node marked as the end of a word. Words with a common prefix share the start of their paths. For example, in a trie of $${tt("to")}$, $${tt("tea")}$ and $${tt("ten")}$, all three words share the edge $${tt("t")}$, and the last two also share $${tt("e")}$. Looking up a word of length $m$ follows at most $m$ edges, however many words are stored. A trie of all the suffixes of a text is called a **suffix trie**, and most of this page is about making it small.`,
    facts: [
      { name: "Tries", tex: T`$$\text{lookup} = O(m), \qquad \text{nodes} \le 1 + \sum_w|w|$$`, when: T`Here $m$ is the length of the word being looked up, and the sum is over the stored words $w$, with $|w|$ the length of $w$. Shared prefixes are stored once, so a trie usually has far fewer nodes than that.` },
      { name: "Suffix trees", tex: T`$$\text{leaves} = n + 1, \qquad \text{internal nodes} \le n$$`, when: T`The suffix tree of $s$ is the suffix trie of $s\$$, with each chain of single-child nodes squeezed into one edge labelled by a pair of positions in the text. The end marker $\$$ gives every suffix its own leaf. It takes $O(n)$ space and $O(n)$ time to build, and finds all $k$ occurrences of a pattern of length $m$ in $O(m + k)$ time.` },
      { name: "Suffix arrays", tex: T`$$s[\mathrm{SA}[1]..] < s[\mathrm{SA}[2]..] < \cdots < s[\mathrm{SA}[n]..]$$`, when: T`Here $s[i..]$ is the suffix starting at position $i$, and $<$ is alphabetical order. The suffix array $\mathrm{SA}$ is just $n$ integers. The occurrences of a pattern form one block of it, which binary search finds in $O(m\log n)$ time.` },
      { name: "The LCP array", tex: T`$$\text{distinct substrings} = \frac{n(n + 1)}{2} - \sum_k\mathrm{LCP}[k]$$`, when: T`$\mathrm{LCP}[k]$ is the length of the longest common prefix of the suffixes starting at $\mathrm{SA}[k - 1]$ and $\mathrm{SA}[k]$, which are neighbours in sorted order. The longest repeated substring has length $\max_k\mathrm{LCP}[k]$, and the longest common prefix of any two suffixes is a range minimum of this array.` },
      { name: "Borders and the failure function", tex: T`$$\pi(i) = \max\{\,k < i : s_1\cdots s_k = s_{i-k+1}\cdots s_i\,\}$$`, when: T`A **border** of a string is a proper prefix that is also a suffix, and $\pi(i)$ is the length of the longest border of $s_1\cdots s_i$. For $${tt("ababa")}$ the values are $0, 0, 1, 2, 3$. Knuth–Morris–Pratt matching uses $\pi$ to find a pattern of length $m$ in a text of length $n$ in $O(n + m)$ time.` },
    ],
    sections: [
      {
        title: T`Worked example, the suffix array of $${tt("banana")}$`,
        body: T`The six suffixes of $${tt("banana")}$, sorted alphabetically, are listed below with their starting positions. The last column is the length of the longest common prefix with the suffix above.
        <table>
          <tr><th>suffix</th><th>starts at</th><th>LCP</th></tr>
          <tr><td>$${tt("a")}$</td><td>$6$</td><td></td></tr>
          <tr><td>$${tt("ana")}$</td><td>$4$</td><td>$1$</td></tr>
          <tr><td>$${tt("anana")}$</td><td>$2$</td><td>$3$</td></tr>
          <tr><td>$${tt("banana")}$</td><td>$1$</td><td>$0$</td></tr>
          <tr><td>$${tt("na")}$</td><td>$5$</td><td>$0$</td></tr>
          <tr><td>$${tt("nana")}$</td><td>$3$</td><td>$2$</td></tr>
        </table>
        So the suffix array is $6, 4, 2, 1, 5, 3$ and the LCP array is $1, 3, 0, 0, 2$.

        <ul>
          <li><b>Searching.</b> The suffixes that start with $${tt("an")}$ are next to each other, in rows $2$ and $3$, so $${tt("an")}$ occurs at positions $4$ and $2$. Binary search finds the block.</li>
          <li><b>Repeats.</b> The largest LCP is $3$, between $${tt("ana")}$ and $${tt("anana")}$, so $${tt("ana")}$ is the longest substring that occurs twice.</li>
          <li><b>Counting.</b> Each suffix contributes its prefixes as substrings, but the first $\mathrm{LCP}$ of them were already counted by the suffix above. So there are $21 - (1 + 3 + 0 + 0 + 2) = 15$ distinct substrings, out of $\frac{6 \cdot 7}{2} = 21$ position pairs.</li>
        </ul>`,
      },
      {
        title: "From suffix tries to suffix trees",
        body: T`A suffix trie has one node for each distinct substring of the text, which can be about $\frac{n^2}{4}$ of them. Most of those nodes have a single child, so squeeze each chain of them into one edge. What's left is the **suffix tree**. Append an end marker $\$$ first, a symbol that appears nowhere else, so that no suffix is a prefix of another and each of the $n + 1$ suffixes of $s\$$ ends at its own leaf. Every internal node now has at least two children, so there are at most $n$ of them. Each edge is labelled by its start and end positions in the text, not by the symbols themselves, so the tree takes $O(n)$ space.

        Weiner in 1973 and McCreight in 1976 built it in linear time, Ukkonen in 1995 did it online, and Farach in 1997 handled alphabets of integers. Once it's built, a pattern occurs once for each leaf below the point where its path ends, and the longest repeated substring is the deepest internal node, counting symbols along the edges.`,
      },
      {
        title: "Suffix arrays and the LCP array",
        body: T`If every node of a suffix tree lists its children in alphabetical order, its leaves from left to right are the suffix array. The suffix array keeps only that order, $n$ integers, about $4n$ bytes, against $10n$ to $20n$ for a carefully built suffix tree. It can still be built in $O(n)$ time, as Kärkkäinen and Sanders showed in 2003.

        Searching a suffix array is a binary search, and each comparison reads up to $m$ symbols, so it costs $O(m\log n)$. The LCP array, which takes $O(n)$ time to compute, recovers most of what the tree knew. The longest common prefix of the suffixes in rows $k$ and $\ell$ is the minimum of $\mathrm{LCP}$ over rows $k + 1$ to $\ell$, which a range minimum structure answers in $O(1)$ time.`,
      },
      {
        title: "Borders and Knuth–Morris–Pratt matching",
        body: T`The simplest way to search a text for a pattern tries every starting point, which takes up to $nm$ comparisons. Knuth–Morris–Pratt matching never moves backwards in the text. It keeps the length $q$ of the part of the pattern that matches so far. When the next symbol matches, $q$ grows by one. When it doesn't, the pattern slides forward to the next place it could still match, which lines up its longest border with the end of what was just read. So $q$ becomes $\pi(q)$, and the same text symbol is tried again.

        For example, take the pattern $${tt("abab")}$, where $\pi = 0, 0, 1, 2$. After matching $${tt("aba")}$, a mismatch sets $q = \pi(3) = 1$, keeping the final $${tt("a")}$ as a fresh start. An amortized argument shows that the total number of comparisons is linear, and the failure function itself comes from matching the pattern against itself in $O(m)$ time. Two of the problems work out the comparison count and the link between borders and periods.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Don't forget the end marker.</b> Without it, a suffix that is a prefix of another, like $${tt("ana")}$ in $${tt("banana")}$, ends partway down an edge instead of at a leaf.</li>
          <li><b>A suffix trie isn't a suffix tree.</b> The trie can have about $\frac{n^2}{4}$ nodes, and only the compressed tree is linear.</li>
          <li><b>Suffix array search isn't $O(\log n)$.</b> Each comparison can read $m$ symbols, so it's $O(m\log n)$, or $O(m + \log n)$ with LCP information.</li>
          <li><b>LCP compares neighbours in sorted order.</b> Suffixes that are next to each other in the text usually aren't next to each other in the array.</li>
          <li><b>Children cost space.</b> An array of $\sigma$ pointers in every node, for an alphabet of $\sigma$ symbols, is fast but large. Hash tables or sorted lists save space at some cost in time.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "A suffix array, live",
      caption: T`Type a word to see its suffixes in sorted order. The coloured part of each suffix is what it shares with the one above it, which is its LCP. Type a pattern, and the suffixes that start with it light up, in one block, as binary search would find them.`,
      mount(el) {
        let text = "banana", pat = "an";
        const clean = (v) => v.toLowerCase().replace(/[^a-z]/g, "").slice(0, 16);
        const inp = (label, value, w) => `<label class="ctl"><span class="ctl-name">${label}</span><input type="text" value="${value}" autocomplete="off" autocapitalize="off" spellcheck="false" style="font:16px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;width:${w};padding:5px 9px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--ink)"></label>`;
        const row = div(el, "controls", inp("text", text, "9.5em") + inp("pattern", pat, "5.5em"));
        const [ti, pi] = row.querySelectorAll("input");
        ti.addEventListener("input", () => { text = clean(ti.value) || "banana"; draw(); });
        pi.addEventListener("input", () => { pat = clean(pi.value); draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "n", label: "Length" }, { id: "d", label: "Distinct substrings" }, { id: "rep", label: "Longest repeat" }, { id: "occ", label: "Pattern starts at" }]);
        function draw() {
          const sorted = suffixes(text), L = lcps(sorted);
          const mono = "font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
          const cell = "padding:3px 8px;text-align:right;font-variant-numeric:tabular-nums";
          let h = `<table style="border-collapse:collapse;margin:4px 0;font-size:15px"><tr style="color:var(--ink-3);font-size:12px"><td style="${cell}">start</td><td style="${cell}">LCP</td><td style="padding:3px 8px">suffix</td></tr>`;
          sorted.forEach((x, k) => {
            const c = k ? L[k - 1] : 0, hit = pat && x.suf.startsWith(pat);
            h += `<tr style="${hit ? "background:color-mix(in srgb, var(--accent) 16%, transparent)" : ""}"><td style="${cell}">${x.i}</td><td style="${cell}">${k ? c : ""}</td><td style="padding:3px 8px;${mono}"><span style="color:var(--accent);font-weight:700">${x.suf.slice(0, c)}</span>${x.suf.slice(c)}</td></tr>`;
          });
          box.innerHTML = h + "</table>";
          const best = L.length ? Math.max(...L) : 0, at = L.indexOf(best);
          const occ = pat ? sorted.filter((x) => x.suf.startsWith(pat)).map((x) => x.i).sort((a, b) => a - b) : [];
          st.update({
            n: `${text.length}`,
            d: `${distinct(text)}`,
            rep: best ? sorted[at + 1].suf.slice(0, best) : "none",
            occ: pat ? (occ.length ? occ.join(", ") : "nowhere") : "–",
          });
        }
        draw();
      },
    },
    thumbs: [
      T`Every substring is a prefix of a suffix. To search all substrings, index all suffixes.`,
      T`A tree whose internal nodes all branch has fewer internal nodes than leaves. That's why compressing chains makes the suffix tree linear.`,
      T`Sorting suffixes puts equal prefixes next to each other, so questions about repeats become questions about neighbours.`,
      T`When a matcher fails, reuse what it already read. The longest border of the matched part tells it where to continue.`,
    ],
    uses: [
      T`<b>Genomics.</b> Read aligners such as BWA and Bowtie search billions of DNA symbols with compressed suffix arrays built on the Burrows–Wheeler transform.`,
      T`<b>Compression.</b> The Burrows–Wheeler transform behind bzip2 is computed from the suffix array, and LZ77 parsers use suffix structures to find long earlier matches.`,
      T`<b>Search and autocomplete.</b> Tries and their compressed forms store dictionaries, routing tables for internet addresses, and the completions a search box suggests.`,
      T`<b>Text tools.</b> Plagiarism and duplicate-code detectors look for long repeated substrings, and grep-like tools use Knuth–Morris–Pratt and its relatives.`,
    ],
    refs: [
      { title: "Algorithms on Strings, Trees, and Sequences", by: "Dan Gusfield", year: 1997, note: T`The standard book on suffix trees and their applications, with a strong slant toward computational biology.` },
      { title: "Suffix arrays: a new method for on-line string searches", by: "Udi Manber and Gene Myers", year: 1993, note: T`The paper that introduced suffix arrays and their search with LCP information.` },
      { title: "Fast pattern matching in strings", by: "Donald Knuth, James Morris and Vaughan Pratt", year: 1977, note: T`The original paper on the failure function and linear-time matching.` },
      { title: "Advanced Data Structures, MIT 6.851", by: "Erik Demaine", year: 2012, url: "https://courses.csail.mit.edu/6.851/", note: T`The string lectures cover suffix trees, suffix arrays and their linear-time construction.` },
    ],
  },

  problems: [
    {
      id: "trienodes",
      title: "Nodes in a trie",
      level: 1,
      prompt: () => T`A trie stores the words $${tt("to")}$, $${tt("tea")}$, $${tt("ted")}$, $${tt("ten")}$, $${tt("in")}$ and $${tt("inn")}$, with one edge per letter. How many nodes does it have, counting the root?`,
      answer: { type: "number", int: true, value: () => 10, traps: [{ value: () => 17, say: "That's one node per letter plus the root, as if no prefixes were shared." }] },
      hints: [T`Each node is the end of the path spelling some prefix of a stored word. So count the distinct prefixes, including the empty one at the root.`],
      solution: () => T`The distinct prefixes are the empty one, $${tt("t")}$, $${tt("to")}$, $${tt("te")}$, $${tt("tea")}$, $${tt("ted")}$, $${tt("ten")}$, $${tt("i")}$, $${tt("in")}$ and $${tt("inn")}$, which makes $10$ nodes. The words have $16$ letters in all, so sharing saved $7$ nodes.`,
      takeaway: "A trie has one node per distinct prefix of its words.",
      check: () => { const set = new Set([""]); for (const w of ["to", "tea", "ted", "ten", "in", "inn"]) for (let k = 1; k <= w.length; k++) set.add(w.slice(0, k)); return { value: set.size, tol: 1e-9 }; },
      followups: [
        {
          id: "triebinary",
          title: "All the binary strings",
          teaser: "Maximum sharing.",
          level: 1,
          prompt: () => T`A trie stores all $2^{10}$ binary strings of length $10$. How many nodes does it have, counting the root?`,
          answer: { type: "number", int: true, value: () => 2047, traps: [{ value: () => 10241, say: "That's one node per symbol plus the root, as if no prefixes were shared." }] },
          hints: [T`The distinct prefixes are all binary strings of length $0$ to $10$.`],
          solution: () => T`There are $2^\ell$ prefixes of length $\ell$, so the trie has $1 + 2 + 4 + \cdots + 2^{10} = 2^{11} - 1 = 2047$ nodes. It's a perfect binary tree, with the stored strings as its leaves.`,
          takeaway: "Binary strings of one length form a perfect binary trie.",
        },
      ],
    },

    {
      id: "suffixtrie",
      title: "How big is a suffix trie?",
      level: 2,
      gen: (r) => ({ k: r.pick([10, 5, 20]) }),
      prompt: (p) => T`The suffix trie of a string stores all its suffixes in a trie, with no end marker. How many nodes, counting the root, does the suffix trie of $${tt("a")}^{${p.k}}${tt("b")}^{${p.k}}$ have? That's $${p.k}$ copies of $${tt("a")}$ followed by $${p.k}$ copies of $${tt("b")}$.`,
      answer: {
        type: "number", int: true,
        value: (p) => (p.k + 1) ** 2,
        traps: [{ value: (p) => 2 * p.k + 1, say: "That's the number of suffixes, counting the empty one. The trie needs a node for every distinct substring." }],
      },
      hints: [
        T`Every node spells a prefix of some suffix, which is a substring. So the nodes are the distinct substrings, plus the root.`,
        (p) => T`The distinct substrings are $${tt("a")}^i$, $${tt("b")}^j$, and $${tt("a")}^i${tt("b")}^j$ with $1 \le i, j \le ${p.k}$. Count each kind.`,
      ],
      solution: (p) => T`There are $${p.k}$ substrings $${tt("a")}^i$, $${p.k}$ substrings $${tt("b")}^j$, and $${p.k}^2$ of the form $${tt("a")}^i${tt("b")}^j$. With the root that's $${p.k}^2 + ${2 * p.k} + 1 = ${(p.k + 1) ** 2}$ nodes. The string has length $n = ${2 * p.k}$, so this is about $\frac{n^2}{4}$, quadratic in the length.`,
      takeaway: T`A suffix trie has a node for every distinct substring, which can be $\Theta(n^2)$ of them.`,
      check: (p) => ({ value: distinct("a".repeat(p.k) + "b".repeat(p.k)) + 1, tol: 1e-9 }),
      followups: [
        {
          id: "suffixtree",
          title: "Squeeze it into a suffix tree",
          teaser: "Count only the branching nodes.",
          level: 2,
          prompt: (p) => T`The suffix tree of $${tt("a")}^{${p.k}}${tt("b")}^{${p.k}}\$$ squeezes out every node of its suffix trie that has a single child. How many nodes does it have, counting the root and the leaves?`,
          answer: { type: "number", int: true, value: (p) => 4 * p.k, traps: [{ value: (p) => 2 * p.k + 1, say: "That's just the leaves. The branching nodes count too." }] },
          hints: [
            T`There's one leaf for each suffix of the string with the end marker, including $\$$ on its own.`,
            T`An internal node is a substring that is followed by two different symbols somewhere in the string. Which substrings are?`,
          ],
          solution: (p) => T`There are $${2 * p.k + 1}$ leaves, one per suffix of the string with $\$$. A substring branches when it's followed by two different symbols. That's the empty string at the root, $${tt("a")}^i$ for $i \le ${p.k - 1}$, followed by $${tt("a")}$ or $${tt("b")}$, and $${tt("b")}^j$ for $j \le ${p.k - 1}$, followed by $${tt("b")}$ or $\$$. The substrings $${tt("a")}^i${tt("b")}^j$ occur only once, so they don't branch. That's $1 + ${p.k - 1} + ${p.k - 1} = ${2 * p.k - 1}$ internal nodes and $${4 * p.k}$ nodes in all, against $${(p.k + 1) ** 2}$ in the trie.`,
          takeaway: T`Every internal node of a suffix tree branches, so it has fewer than $n + 1$ of them and $O(n)$ nodes in all.`,
          check: (p) => ({ value: suffixTreeNodes("a".repeat(p.k) + "b".repeat(p.k) + "$"), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "distinctsub",
      title: "Distinct substrings from the LCP array",
      level: 2,
      gen: (r) => ({ w: r.pick(["cocoa", "papaya", "mamma", "tomato"]) }),
      prompt: (p) => T`How many distinct nonempty substrings does $${tt(p.w)}$ have?`,
      answer: { type: "number", int: true, value: (p) => distinct(p.w), traps: [{ value: (p) => (p.w.length * (p.w.length + 1)) / 2, say: "That counts every pair of positions, so a repeated substring is counted more than once." }] },
      hints: [
        T`Sort the suffixes, and find the longest common prefix of each one with the suffix above it.`,
        T`Each suffix of length $\ell$ contributes its $\ell$ prefixes, but the first $\mathrm{LCP}$ of them were already counted by the suffix above.`,
      ],
      solution: (p) => {
        const sorted = suffixes(p.w), L = lcps(sorted), n = p.w.length, tot = (n * (n + 1)) / 2;
        return T`The sorted suffixes are $${sorted.map((x) => tt(x.suf)).join(",\\ ")}$, and their LCPs with the suffix above are $${L.join(", ")}$. So there are $${tot} - ${L.reduce((a, b) => a + b, 0)} = ${distinct(p.w)}$ distinct substrings, out of $${tot}$ position pairs. Only repeats that are next to each other in sorted order need checking, which is why the count takes linear time once the arrays are built.`;
      },
      takeaway: T`Distinct substrings are $\frac{n(n+1)}{2}$ minus the sum of the LCP array.`,
      check: (p) => { const L = lcps(suffixes(p.w)), n = p.w.length; return { value: (n * (n + 1)) / 2 - L.reduce((a, b) => a + b, 0), tol: 1e-9 }; },
      followups: [
        {
          id: "longestrepeat",
          title: "The longest repeat",
          teaser: "Read it off the LCPs.",
          level: 1,
          prompt: (p) => T`What is the length of the longest substring that occurs at least twice in $${tt(p.w)}$?`,
          answer: { type: "number", int: true, value: (p) => Math.max(...lcps(suffixes(p.w))) },
          hints: [T`A substring occurs twice exactly when it's a common prefix of two suffixes. Which two suffixes share the longest prefix?`],
          solution: (p) => { const sorted = suffixes(p.w), L = lcps(sorted), b = Math.max(...L), k = L.indexOf(b); return T`The largest LCP is $${b}$, between $${tt(sorted[k].suf)}$ and $${tt(sorted[k + 1].suf)}$, so the longest repeat is $${tt(sorted[k + 1].suf.slice(0, b))}$. The two suffixes with the longest common prefix are always neighbours in sorted order.`; },
          takeaway: "The longest repeated substring is the largest entry of the LCP array.",
          check: (p) => { let best = 0; for (let i = 0; i < p.w.length; i++) for (let j = i + 1; j <= p.w.length; j++) { const w = p.w.slice(i, j); if (p.w.indexOf(w, i + 1) >= 0) best = Math.max(best, w.length); } return { value: best, tol: 1e-9 }; },
        },
      ],
    },

    {
      id: "kmppi",
      title: "The longest border",
      level: 1,
      gen: (r) => ({ w: r.pick(["abacabab", "aabaaab", "abcabcab"]) }),
      prompt: (p) => T`A border of a string is a proper prefix that is also a suffix. What is the length of the longest border of $${tt(p.w)}$, which is its failure function value at the last position?`,
      answer: { type: "number", int: true, value: (p) => border(p.w) },
      hints: [T`Try the longest candidates first. Compare the prefix and the suffix of each length.`],
      solution: (p) => { const b = border(p.w); return T`The prefix and suffix of length $${b}$ are both $${tt(p.w.slice(0, b))}$, and no longer prefix matches the suffix of the same length. So $\pi = ${b}$. A border can overlap itself, as long as it's shorter than the whole string.`; },
      takeaway: "The failure function is the length of the longest proper prefix that is also a suffix.",
      followups: [
        {
          id: "kmpcompare",
          title: "How many comparisons?",
          teaser: "An amortized count.",
          level: 2,
          prompt: () => T`Knuth–Morris–Pratt matching searches a text of $10^6$ symbols for a pattern of $1000$ symbols. At most about how many symbol comparisons does it make?`,
          answer: { type: "number", approx: true, value: () => 2e6, traps: [{ value: () => 1e9, say: "That's trying every starting point. Knuth–Morris–Pratt matching never moves backwards in the text." }] },
          hints: [T`Each comparison either moves forward in the text or shrinks the matched length $q$. How many times can $q$ shrink?`],
          solution: () => T`A successful comparison moves forward in the text, which happens at most $10^6$ times. A failed one either moves forward, when $q = 0$, or replaces $q$ by the smaller $\pi(q)$. Since $q$ grows by at most one per text symbol, it can shrink at most $10^6$ times in total. So there are at most about $2 \cdot 10^6$ comparisons, whatever the pattern.`,
          takeaway: T`The matched length grows at most one step per text symbol, so it can't fall back more than $n$ times.`,
        },
      ],
    },

    {
      id: "period",
      title: "Borders and periods",
      level: 2,
      gen: (r) => r.pick([{ n: 12, b: 8 }, { n: 10, b: 7 }, { n: 15, b: 10 }]),
      prompt: (p) => T`A string of length $${p.n}$ has longest border of length $${p.b}$. Its period is the smallest $p > 0$ with $s_i = s_{i+p}$ for every $i$ from $1$ to $${p.n} - p$. What is its period?`,
      answer: { type: "number", int: true, value: (p) => p.n - p.b, traps: [{ value: (p) => p.b, say: "That's the border. Line it up with itself and see how far apart the two copies are." }] },
      hints: [
        (p) => T`The prefix of length $${p.b}$ equals the suffix of length $${p.b}$. Line them up. Which symbols does that say are equal?`,
        T`A longer border gives a shorter period.`,
      ],
      solution: (p) => { const q = p.n - p.b, ex = "abcdefghij".slice(0, q).repeat(Math.ceil(p.n / q)).slice(0, p.n); return T`A border of length $b$ means $s_1\cdots s_b = s_{n-b+1}\cdots s_n$, which says $s_i = s_{i + n - b}$ for every $i \le b$. That's period $n - b$. In the other direction, a period $p$ gives a border of length $n - p$. So the shortest period is the string length minus the longest border, $${p.n} - ${p.b} = ${q}$. For example, $${tt(ex)}$ has longest border $${p.b}$ and period $${q}$.${p.n % q === 0 ? T` Since $${q}$ divides $${p.n}$, the string is a block of $${q}$ symbols repeated $${p.n / q}$ times.` : ""}`; },
      takeaway: T`Borders and periods are the same thing seen two ways. A string of length $n$ with longest border $b$ has shortest period $n - b$.`,
      check: (p) => { const q = p.n - p.b, ex = "abcdefghij".slice(0, q).repeat(Math.ceil(p.n / q)).slice(0, p.n); return { value: border(ex) === p.b ? period(ex) : -1, tol: 1e-9 }; },
    },

    {
      id: "maxdistinct",
      title: "The most distinct substrings",
      level: 3,
      prompt: () => T`What is the largest number of distinct nonempty substrings that a binary string of length $10$ can have?`,
      answer: {
        type: "number", int: true,
        value: () => 42,
        traps: [{ value: () => 55, say: T`That's every pair of positions. Short substrings must repeat, since there are only two strings of length $1$.` }],
      },
      hints: [
        T`Count by length. The string has $11 - \ell$ substrings of length $\ell$, and there are only $2^\ell$ binary strings of that length.`,
        T`So the count is at most $\sum_\ell\min(2^\ell, 11 - \ell)$. Can one string reach the bound for every length at once?`,
        T`For length $3$ it would need all $8$ strings of length $3$ in its $8$ windows of length $3$, each exactly once.`,
      ],
      solution: () => T`For each length $\ell$ there are at most $\min(2^\ell, 11 - \ell)$ distinct substrings, which gives $2 + 4 + 8 + 7 + 6 + 5 + 4 + 3 + 2 + 1 = 42$. The string $${tt("0001011100")}$ reaches it. Its eight windows of length $3$ are $${tt("000")}$, $${tt("001")}$, $${tt("010")}$, $${tt("101")}$, $${tt("011")}$, $${tt("111")}$, $${tt("110")}$ and $${tt("100")}$, all different, so all its longer windows are different too, and it contains all four strings of length $2$. A string that contains every string of length $k$ exactly once as a window is a de Bruijn sequence, and it makes the counts of the short and long substrings both as large as they can be.`,
      takeaway: T`Distinct substrings of each length are capped by $2^\ell$ and by $n - \ell + 1$, and a de Bruijn sequence meets both caps at once.`,
      check: () => { let best = 0; for (let x = 0; x < 1024; x++) best = Math.max(best, distinct(x.toString(2).padStart(10, "0"))); return { value: best, tol: 1e-9 }; },
      followups: [
        {
          id: "mindistinct",
          title: "And the fewest",
          teaser: "Make everything repeat.",
          level: 1,
          prompt: () => T`What is the fewest distinct nonempty substrings a string of length $10$ can have?`,
          answer: { type: "number", int: true, value: () => 10 },
          hints: [T`There's at least one substring of each length from $1$ to $10$.`],
          solution: () => T`Each length from $1$ to $10$ has at least one substring, so there are at least $10$, and $${tt("0000000000")}$ has exactly $10$, the runs of $1$ to $10$ zeros.`,
          takeaway: "A string of one repeated symbol has exactly one substring of each length.",
          check: () => ({ value: distinct("0000000000"), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "palindromes",
      title: "How many palindromes fit?",
      level: 3,
      prompt: () => T`A palindrome reads the same backwards, like $${tt("abba")}$ or $${tt("c")}$. Over any alphabet, what is the largest number of distinct nonempty palindromes that can occur as substrings of a string of length $10$?`,
      answer: {
        type: "number", int: true,
        value: () => 10,
        traps: [{ value: () => 55, say: "That's every substring. Most substrings of most strings aren't palindromes, and repeats count once." }],
      },
      hints: [
        T`Add the symbols one at a time. When a symbol is added at the end, which new palindromes can end at it?`,
        T`Take the longest palindrome ending at the new symbol. Any shorter palindrome ending there is a suffix of it. Reflect it through the middle of the long one. Where else does it occur?`,
      ],
      solution: () => T`Let $P$ be the longest palindrome ending at the newly added symbol, and let $Q$ be a shorter palindrome ending there. $Q$ is a suffix of $P$, and reversing $P$ turns that suffix into a prefix. Both are palindromes, so $Q$ is also a prefix of $P$, which ends before the new symbol, so $Q$ isn't new. At most one new palindrome appears per symbol, so there are at most $10$, and $${tt("aaaaaaaaaa")}$ has exactly $10$. This is why the palindromic tree, which stores every distinct palindrome of a string, has at most $n + 2$ nodes.`,
      takeaway: T`Each new symbol adds at most one new palindrome, the longest one ending there, so a string of length $n$ has at most $n$ distinct palindromes.`,
      check: () => {
        let best = 0;
        const s = new Array(10);
        const rec = (k) => { if (k === 10) { best = Math.max(best, palindromes(s.join(""))); return; } for (const c of "abc") { s[k] = c; rec(k + 1); } };
        rec(0);
        return { value: best, tol: 1e-9 };
      },
    },
  ],
};
