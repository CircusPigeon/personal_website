// Written by tools/verify_reductions.py; do not edit by hand.
window.HARDNESS_CHECKS = {
 "date": "2026-10-26",
 "checks": {
  "clause gadgets": {
   "name": "clause gadgets",
   "ok": true,
   "kind": "exhaustive",
   "trials": 8,
   "yes": 0,
   "no": 0
  },
  "crossover gadget": {
   "name": "crossover gadget",
   "ok": true,
   "kind": "exhaustive",
   "trials": 1594323,
   "yes": 0,
   "no": 0
  },
  "SAT -> 3SAT (Garey-Johnson exact-3 splitting)": {
   "name": "SAT -> 3SAT (Garey-Johnson exact-3 splitting)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 177,
   "no": 123
  },
  "SAT -> 3SAT (Karp 1972 splitting)": {
   "name": "SAT -> 3SAT (Karp 1972 splitting)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 173,
   "no": 127
  },
  "SAT -> 0-1 Integer Programming (Karp)": {
   "name": "SAT -> 0-1 Integer Programming (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 99,
   "no": 101
  },
  "SAT -> Clique (Karp)": {
   "name": "SAT -> Clique (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 111,
   "no": 89
  },
  "3SAT -> Independent Set (Kleinberg-Tardos)": {
   "name": "3SAT -> Independent Set (Kleinberg-Tardos)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 166,
   "no": 34
  },
  "3SAT -> Vertex Cover (Garey-Johnson)": {
   "name": "3SAT -> Vertex Cover (Garey-Johnson)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 121,
   "no": 29
  },
  "Clique -> Independent Set (complement)": {
   "name": "Clique -> Independent Set (complement)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 121,
   "no": 79
  },
  "Independent Set -> Clique (complement)": {
   "name": "Independent Set -> Clique (complement)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 116,
   "no": 84
  },
  "Independent Set -> Vertex Cover (V minus S)": {
   "name": "Independent Set -> Vertex Cover (V minus S)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 117,
   "no": 83
  },
  "Vertex Cover -> Independent Set (V minus C)": {
   "name": "Vertex Cover -> Independent Set (V minus C)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 136,
   "no": 64
  },
  "Clique -> Vertex Cover (Karp: complement, n-k)": {
   "name": "Clique -> Vertex Cover (Karp: complement, n-k)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 112,
   "no": 88
  },
  "Vertex Cover -> Clique (G&J Lemma 3.1)": {
   "name": "Vertex Cover -> Clique (G&J Lemma 3.1)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 123,
   "no": 77
  },
  "Clique -> Set Packing (Karp)": {
   "name": "Clique -> Set Packing (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 104,
   "no": 46
  },
  "Vertex Cover -> Set Cover (Karp)": {
   "name": "Vertex Cover -> Set Cover (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 100,
   "no": 50
  },
  "Vertex Cover -> Hitting Set (G&J restriction)": {
   "name": "Vertex Cover -> Hitting Set (G&J restriction)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 111,
   "no": 39
  },
  "Set Cover -> Hitting Set (transpose)": {
   "name": "Set Cover -> Hitting Set (transpose)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 135,
   "no": 65
  },
  "Vertex Cover -> Dominating Set": {
   "name": "Vertex Cover -> Dominating Set",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 113,
   "no": 37
  },
  "Set Cover -> Dominating Set (split graph)": {
   "name": "Set Cover -> Dominating Set (split graph)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 97,
   "no": 53
  },
  "Dominating Set -> Set Cover (closed neighborhoods)": {
   "name": "Dominating Set -> Set Cover (closed neighborhoods)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 80,
   "no": 70
  },
  "Vertex Cover -> Feedback Vertex Set (Karp)": {
   "name": "Vertex Cover -> Feedback Vertex Set (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 101,
   "no": 49
  },
  "Vertex Cover -> Feedback Arc Set (Karp)": {
   "name": "Vertex Cover -> Feedback Arc Set (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 100,
   "yes": 74,
   "no": 26
  },
  "Vertex Cover -> Directed Ham. Circuit (Karp/Lawler)": {
   "name": "Vertex Cover -> Directed Ham. Circuit (Karp/Lawler)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 116,
   "no": 34
  },
  "Vertex Cover -> Ham. Circuit (G&J 12-vertex gadget)": {
   "name": "Vertex Cover -> Ham. Circuit (G&J 12-vertex gadget)",
   "ok": true,
   "kind": "random",
   "trials": 60,
   "yes": 53,
   "no": 7
  },
  "3SAT -> Directed Ham. Circuit (Kleinberg-Tardos)": {
   "name": "3SAT -> Directed Ham. Circuit (Kleinberg-Tardos)",
   "ok": true,
   "kind": "random",
   "trials": 80,
   "yes": 74,
   "no": 6
  },
  "Directed HC -> Undirected HC (Karp/Tarjan)": {
   "name": "Directed HC -> Undirected HC (Karp/Tarjan)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 35,
   "no": 115
  },
  "Undirected HC -> Directed HC (both arcs)": {
   "name": "Undirected HC -> Directed HC (both arcs)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 50,
   "no": 100
  },
  "Ham. Circuit -> Ham. Path (G&J)": {
   "name": "Ham. Circuit -> Ham. Path (G&J)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 38,
   "no": 112
  },
  "Ham. Circuit -> TSP (weights 1/2, bound n)": {
   "name": "Ham. Circuit -> TSP (weights 1/2, bound n)",
   "ok": true,
   "kind": "random",
   "trials": 120,
   "yes": 25,
   "no": 95
  },
  "Ham. Path -> Longest Path (K = n-1)": {
   "name": "Ham. Path -> Longest Path (K = n-1)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 67,
   "no": 83
  },
  "Ham. Path -> Degree-Constrained Spanning Tree": {
   "name": "Ham. Path -> Degree-Constrained Spanning Tree",
   "ok": true,
   "kind": "random",
   "trials": 100,
   "yes": 57,
   "no": 43
  },
  "3SAT -> Chromatic Number (Karp, corrected)": {
   "name": "3SAT -> Chromatic Number (Karp, corrected)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 76,
   "no": 74
  },
  "3SAT -> Chromatic Number (Karp, AS PRINTED)": {
   "name": "3SAT -> Chromatic Number (Karp, AS PRINTED)",
   "ok": true,
   "kind": "counterexample",
   "trials": 1,
   "yes": 0,
   "no": 0
  },
  "3SAT -> 3-Coloring (GJS / Stockmeyer OR-gadgets)": {
   "name": "3SAT -> 3-Coloring (GJS / Stockmeyer OR-gadgets)",
   "ok": true,
   "kind": "random",
   "trials": 100,
   "yes": 85,
   "no": 15
  },
  "Chromatic Number -> Clique Cover (Karp: complement)": {
   "name": "Chromatic Number -> Clique Cover (Karp: complement)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 78,
   "no": 72
  },
  "Chromatic Number -> Exact Cover (Karp)": {
   "name": "Chromatic Number -> Exact Cover (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 100,
   "yes": 49,
   "no": 51
  },
  "Exact Cover -> 3-Dimensional Matching (Karp/Lawler)": {
   "name": "Exact Cover -> 3-Dimensional Matching (Karp/Lawler)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 106,
   "no": 44
  },
  "Exact Cover -> Steiner Tree (Karp, AS PRINTED)": {
   "name": "Exact Cover -> Steiner Tree (Karp, AS PRINTED)",
   "ok": true,
   "kind": "counterexample",
   "trials": 1,
   "yes": 0,
   "no": 0
  },
  "Exact Cover -> Subset Sum ('Knapsack', Karp)": {
   "name": "Exact Cover -> Subset Sum ('Knapsack', Karp)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 137,
   "no": 63
  },
  "3SAT -> Subset Sum (Sipser digits)": {
   "name": "3SAT -> Subset Sum (Sipser digits)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 120,
   "no": 30
  },
  "Subset Sum -> Partition (Karp)": {
   "name": "Subset Sum -> Partition (Karp)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 95,
   "no": 205
  },
  "Subset Sum -> Knapsack (s = v)": {
   "name": "Subset Sum -> Knapsack (s = v)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 68,
   "no": 132
  },
  "Partition -> Knapsack (G&J restriction)": {
   "name": "Partition -> Knapsack (G&J restriction)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 55,
   "no": 145
  },
  "Subset Sum -> Job Sequencing (Karp, k = sum - b)": {
   "name": "Subset Sum -> Job Sequencing (Karp, k = sum - b)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 51,
   "no": 99
  },
  "Partition -> Max Cut (Karp, W = (sum c)^2/4)": {
   "name": "Partition -> Max Cut (Karp, W = (sum c)^2/4)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 59,
   "no": 141
  },
  "Partition -> Max Cut (Karp, W AS PRINTED)": {
   "name": "Partition -> Max Cut (Karp, W AS PRINTED)",
   "ok": true,
   "kind": "counterexample",
   "trials": 2,
   "yes": 0,
   "no": 0
  },
  "Partition -> Bin Packing (2 bins)": {
   "name": "Partition -> Bin Packing (2 bins)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 43,
   "no": 157
  },
  "3-Partition -> Bin Packing (strong)": {
   "name": "3-Partition -> Bin Packing (strong)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 108,
   "no": 42
  },
  "3DM -> Partition (G&J Thm 3.5)": {
   "name": "3DM -> Partition (G&J Thm 3.5)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 135,
   "no": 65
  },
  "3DM -> X3C (restriction)": {
   "name": "3DM -> X3C (restriction)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 138,
   "no": 62
  },
  "3SAT -> 3DM (G&J Thm 3.2)": {
   "name": "3SAT -> 3DM (G&J Thm 3.2)",
   "ok": true,
   "kind": "random",
   "trials": 60,
   "yes": 40,
   "no": 20
  },
  "X3C -> Partition into Triangles (G&J local replacement)": {
   "name": "X3C -> Partition into Triangles (G&J local replacement)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 112,
   "no": 38
  },
  "X3C -> Set Cover (K = q)": {
   "name": "X3C -> Set Cover (K = q)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 117,
   "no": 33
  },
  "X3C -> Set Packing (K = q)": {
   "name": "X3C -> Set Packing (K = q)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 115,
   "no": 35
  },
  "X3C -> Exact Cover (restriction)": {
   "name": "X3C -> Exact Cover (restriction)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 115,
   "no": 35
  },
  "X3C -> Steiner Tree (G&J, unit weights, K = 4q)": {
   "name": "X3C -> Steiner Tree (G&J, unit weights, K = 4q)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 111,
   "no": 39
  },
  "3SAT -> NAE-3SAT (one fresh var per clause + global F)": {
   "name": "3SAT -> NAE-3SAT (one fresh var per clause + global F)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 163,
   "no": 37
  },
  "3SAT -> 1-in-3-SAT (Schaefer-style gadget)": {
   "name": "3SAT -> 1-in-3-SAT (Schaefer-style gadget)",
   "ok": true,
   "kind": "random",
   "trials": 120,
   "yes": 106,
   "no": 14
  },
  "1-in-3-SAT -> Exact Cover": {
   "name": "1-in-3-SAT -> Exact Cover",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 61,
   "no": 139
  },
  "3SAT -> MAX-2-SAT (Garey-Johnson-Stockmeyer)": {
   "name": "3SAT -> MAX-2-SAT (Garey-Johnson-Stockmeyer)",
   "ok": true,
   "kind": "random",
   "trials": 100,
   "yes": 87,
   "no": 13
  },
  "NAE-3SAT -> Set Splitting (Lovasz)": {
   "name": "NAE-3SAT -> Set Splitting (Lovasz)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 87,
   "no": 63
  },
  "NAE-3SAT -> Max Cut (heavy literal edges + clause triangles)": {
   "name": "NAE-3SAT -> Max Cut (heavy literal edges + clause triangles)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 90,
   "no": 60
  },
  "Max Cut -> Ising ground state (J = -w)": {
   "name": "Max Cut -> Ising ground state (J = -w)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 158,
   "no": 42
  },
  "Independent Set -> LCS (Maier 1978)": {
   "name": "Independent Set -> LCS (Maier 1978)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 99,
   "no": 51
  },
  "Latin Square Completion -> Sudoku (Yato-Seta)": {
   "name": "Latin Square Completion -> Sudoku (Yato-Seta)",
   "ok": true,
   "kind": "random",
   "trials": 120,
   "yes": 94,
   "no": 26
  },
  "Circuit-SAT -> SAT (Tseitin)": {
   "name": "Circuit-SAT -> SAT (Tseitin)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 282,
   "no": 18
  },
  "SAT -> Circuit-SAT (formula is a circuit)": {
   "name": "SAT -> Circuit-SAT (formula is a circuit)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 150,
   "no": 50
  },
  "TQBF -> QBF in 3-CNF (split clauses, new vars innermost E)": {
   "name": "TQBF -> QBF in 3-CNF (split clauses, new vars innermost E)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 45,
   "no": 155
  },
  "QBF -> Geography (Sipser / Lichtenstein-Sipser)": {
   "name": "QBF -> Geography (Sipser / Lichtenstein-Sipser)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 129,
   "no": 21
  },
  "QBF -> Edge Geography (Sipser's graph, sides swapped)": {
   "name": "QBF -> Edge Geography (Sipser's graph, sides swapped)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 122,
   "no": 28
  },
  "QBF -> Node Kayles (Schaefer 1978)": {
   "name": "QBF -> Node Kayles (Schaefer 1978)",
   "ok": true,
   "kind": "random",
   "trials": 120,
   "yes": 75,
   "no": 45
  },
  "SAT reconfiguration -> Independent Set reconfiguration (Ito et al.)": {
   "name": "SAT reconfiguration -> Independent Set reconfiguration (Ito et al.)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 119,
   "no": 31
  },
  "Rush Hour AND gadget (Hearn-Demaine Fig. 14b)": {
   "name": "Rush Hour AND gadget (Hearn-Demaine Fig. 14b)",
   "ok": true,
   "kind": "exhaustive",
   "trials": 26,
   "yes": 0,
   "no": 0
  },
  "Rush Hour protected OR gadget (Hearn-Demaine Fig. 14c)": {
   "name": "Rush Hour protected OR gadget (Hearn-Demaine Fig. 14c)",
   "ok": true,
   "kind": "exhaustive",
   "trials": 18,
   "yes": 0,
   "no": 0
  },
  "CNF-SAT -> Orthogonal Vectors (Williams split and list)": {
   "name": "CNF-SAT -> Orthogonal Vectors (Williams split and list)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 104,
   "no": 96
  },
  "Hitting Set -> Orthogonal Vectors (block-and-remove self-reduction)": {
   "name": "Hitting Set -> Orthogonal Vectors (block-and-remove self-reduction)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 148,
   "no": 52
  },
  "Orthogonal Vectors -> Diameter 2 vs 3 (Roditty-Vassilevska Williams)": {
   "name": "Orthogonal Vectors -> Diameter 2 vs 3 (Roditty-Vassilevska Williams)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 115,
   "no": 85
  },
  "Backurs-Indyk vector gadgets (Theorem 2, scaled constants)": {
   "name": "Backurs-Indyk vector gadgets (Theorem 2, scaled constants)",
   "ok": true,
   "kind": "exhaustive",
   "trials": 170,
   "yes": 0,
   "no": 0
  },
  "Orthogonal Vectors -> Edit Distance (Backurs-Indyk, scaled constants)": {
   "name": "Orthogonal Vectors -> Edit Distance (Backurs-Indyk, scaled constants)",
   "ok": true,
   "kind": "random",
   "trials": 30,
   "yes": 11,
   "no": 19
  },
  "Most-Orthogonal Vectors -> Weighted LCS (Abboud-Backurs-Vassilevska Williams)": {
   "name": "Most-Orthogonal Vectors -> Weighted LCS (Abboud-Backurs-Vassilevska Williams)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 129,
   "no": 21
  },
  "Weighted LCS -> LCS (repeat each letter by its weight)": {
   "name": "Weighted LCS -> LCS (repeat each letter by its weight)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "Ulam distance -> LIS (relabel by position)": {
   "name": "Ulam distance -> LIS (relabel by position)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "LCS -> Ulam distance on strings (n + m - 2 LCS)": {
   "name": "LCS -> Ulam distance on strings (n + m - 2 LCS)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "Edit Distance -> Weighted ED (unit costs)": {
   "name": "Edit Distance -> Weighted ED (unit costs)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "Ulam distance on strings -> Weighted ED (substitutions cost 2)": {
   "name": "Ulam distance on strings -> Weighted ED (substitutions cost 2)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "LIS -> LCS (sorted distinct values)": {
   "name": "LIS -> LCS (sorted distinct values)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "Convolution 3SUM -> 3SUM (pack index with value)": {
   "name": "Convolution 3SUM -> 3SUM (pack index with value)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 116,
   "no": 184
  },
  "3SUM -> GeomBase (Gajentaan-Overmars)": {
   "name": "3SUM -> GeomBase (Gajentaan-Overmars)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 167,
   "no": 133
  },
  "GeomBase -> 3SUM (back to sums)": {
   "name": "GeomBase -> 3SUM (back to sums)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 156,
   "no": 144
  },
  "Collinearity -> Point on 3 Lines (shear, then duality)": {
   "name": "Collinearity -> Point on 3 Lines (shear, then duality)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 126,
   "no": 74
  },
  "APSP -> (min,+) product (repeated squaring)": {
   "name": "APSP -> (min,+) product (repeated squaring)",
   "ok": true,
   "kind": "function",
   "trials": 200,
   "yes": 0,
   "no": 0
  },
  "(min,+) product -> APSP (three-layer graph)": {
   "name": "(min,+) product -> APSP (three-layer graph)",
   "ok": true,
   "kind": "function",
   "trials": 200,
   "yes": 0,
   "no": 0
  },
  "(min,+) product -> Negative Triangle (Vassilevska Williams-Williams)": {
   "name": "(min,+) product -> Negative Triangle (Vassilevska Williams-Williams)",
   "ok": true,
   "kind": "function",
   "trials": 120,
   "yes": 0,
   "no": 0
  },
  "Negative Triangle -> (min,+) product": {
   "name": "Negative Triangle -> (min,+) product",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 262,
   "no": 38
  },
  "Negative Triangle -> Metricity": {
   "name": "Negative Triangle -> Metricity",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 169,
   "no": 31
  },
  "(max,+) convolution -> Convolution upper bound (Cygan et al. Thm 7)": {
   "name": "(max,+) convolution -> Convolution upper bound (Cygan et al. Thm 7)",
   "ok": true,
   "kind": "function",
   "trials": 150,
   "yes": 0,
   "no": 0
  },
  "Convolution upper bound -> Superadditivity Testing (Cygan et al. Thm 6)": {
   "name": "Convolution upper bound -> Superadditivity Testing (Cygan et al. Thm 6)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 118,
   "no": 182
  },
  "Superadditivity Testing -> Unbounded Knapsack (Cygan et al. Thm 5, D enlarged)": {
   "name": "Superadditivity Testing -> Unbounded Knapsack (Cygan et al. Thm 5, D enlarged)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 195,
   "no": 105
  },
  "Superadditivity Testing -> Unbounded Knapsack (Cygan et al. Thm 5, AS PRINTED)": {
   "name": "Superadditivity Testing -> Unbounded Knapsack (Cygan et al. Thm 5, AS PRINTED)",
   "ok": true,
   "kind": "counterexample",
   "trials": 1,
   "yes": 0,
   "no": 0
  },
  "Unbounded Knapsack -> 0/1 Knapsack (Cygan et al. Thm 3)": {
   "name": "Unbounded Knapsack -> 0/1 Knapsack (Cygan et al. Thm 3)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "BMM -> Triangle Detection (find and delete)": {
   "name": "BMM -> Triangle Detection (find and delete)",
   "ok": true,
   "kind": "function",
   "trials": 200,
   "yes": 0,
   "no": 0
  },
  "Triangle Detection -> BMM (square the adjacency matrix)": {
   "name": "Triangle Detection -> BMM (square the adjacency matrix)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 82,
   "no": 218
  },
  "BMM -> Transitive Closure (three-layer graph)": {
   "name": "BMM -> Transitive Closure (three-layer graph)",
   "ok": true,
   "kind": "function",
   "trials": 200,
   "yes": 0,
   "no": 0
  },
  "Element Distinctness -> Sorting (compare neighbors)": {
   "name": "Element Distinctness -> Sorting (compare neighbors)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 186,
   "no": 114
  },
  "Sorting -> Convex Hull (lift to a parabola)": {
   "name": "Sorting -> Convex Hull (lift to a parabola)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "Element Distinctness -> Closest Pair (distance zero)": {
   "name": "Element Distinctness -> Closest Pair (distance zero)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 199,
   "no": 101
  },
  "Element Distinctness -> 3SUM (index-packed differences)": {
   "name": "Element Distinctness -> 3SUM (index-packed differences)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 125,
   "no": 175
  },
  "Closest Pair -> Euclidean MST (shortest tree edge)": {
   "name": "Closest Pair -> Euclidean MST (shortest tree edge)",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "Delaunay Triangulation -> 3D Convex Hull (lift to a paraboloid)": {
   "name": "Delaunay Triangulation -> 3D Convex Hull (lift to a paraboloid)",
   "ok": true,
   "kind": "function",
   "trials": 150,
   "yes": 0,
   "no": 0
  },
  "Negative Triangle -> Minimum Weight Cycle (add 8M, VWW Thm F.3)": {
   "name": "Negative Triangle -> Minimum Weight Cycle (add 8M, VWW Thm F.3)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 106,
   "no": 94
  },
  "Minimum Triangle -> Second Shortest Simple Path (VWW Thm F.4)": {
   "name": "Minimum Triangle -> Second Shortest Simple Path (VWW Thm F.4)",
   "ok": true,
   "kind": "function",
   "trials": 150,
   "yes": 0,
   "no": 0
  },
  "Negative Triangle -> Radius (AGVW Lemma 2.3)": {
   "name": "Negative Triangle -> Radius (AGVW Lemma 2.3)",
   "ok": true,
   "kind": "random",
   "trials": 100,
   "yes": 51,
   "no": 49
  },
  "Negative Triangle -> Median (AGVW Lemma 2.4)": {
   "name": "Negative Triangle -> Median (AGVW Lemma 2.4)",
   "ok": true,
   "kind": "random",
   "trials": 100,
   "yes": 50,
   "no": 50
  },
  "(min,+) convolution -> (min,+) products of sqrt(n) blocks (Bremner et al. Thm 13)": {
   "name": "(min,+) convolution -> (min,+) products of sqrt(n) blocks (Bremner et al. Thm 13)",
   "ok": true,
   "kind": "function",
   "trials": 200,
   "yes": 0,
   "no": 0
  },
  "Superadditivity Testing -> Max Consecutive Subsums (Cygan et al. Thm 18)": {
   "name": "Superadditivity Testing -> Max Consecutive Subsums (Cygan et al. Thm 18)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 173,
   "no": 127
  },
  "Max Consecutive Subsums -> (max,+) convolution of prefix sums": {
   "name": "Max Consecutive Subsums -> (max,+) convolution of prefix sums",
   "ok": true,
   "kind": "function",
   "trials": 300,
   "yes": 0,
   "no": 0
  },
  "OMv (one vector pair) -> s-t Reachability": {
   "name": "OMv (one vector pair) -> s-t Reachability",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 148,
   "no": 152
  },
  "Multiphase -> Dynamic Reachability (Patrascu)": {
   "name": "Multiphase -> Dynamic Reachability (Patrascu)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 82,
   "no": 218
  },
  "Hitting Set -> Radius 2 vs 3 (AVWW16 Thm 1.1)": {
   "name": "Hitting Set -> Radius 2 vs 3 (AVWW16 Thm 1.1)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 138,
   "no": 162
  },
  "Orthogonal Vectors -> Hamming Closest Pair (Alman-Williams Thm 1.4)": {
   "name": "Orthogonal Vectors -> Hamming Closest Pair (Alman-Williams Thm 1.4)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 227,
   "no": 73
  },
  "Edit Distance <= DTW of interleaved strings (ABV Lemma 7)": {
   "name": "Edit Distance <= DTW of interleaved strings (ABV Lemma 7)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 158,
   "no": 42
  },
  "CNF-SAT of any clause width -> Orthogonal Vectors (split and list, no sparsification)": {
   "name": "CNF-SAT of any clause width -> Orthogonal Vectors (split and list, no sparsification)",
   "ok": true,
   "kind": "random",
   "trials": 200,
   "yes": 154,
   "no": 46
  },
  "CNF-SAT -> Longest Common Substring with don't cares (AVWW14 Lemma 1)": {
   "name": "CNF-SAT -> Longest Common Substring with don't cares (AVWW14 Lemma 1)",
   "ok": true,
   "kind": "random",
   "trials": 150,
   "yes": 110,
   "no": 40
  },
  "Set Cover -> Set Partitioning -> Subset Sum (Cygan et al. Thms 4.11-4.12)": {
   "name": "Set Cover -> Set Partitioning -> Subset Sum (Cygan et al. Thms 4.11-4.12)",
   "ok": true,
   "kind": "random",
   "trials": 300,
   "yes": 189,
   "no": 111
  }
 }
};
