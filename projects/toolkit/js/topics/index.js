// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=6975219f7ee5";
import independence from "./independence.js?v=6975219f7ee5";
import moments from "./moments.js?v=6975219f7ee5";
import averages from "./averages.js?v=6975219f7ee5";
import markov from "./markov.js?v=6975219f7ee5";
import chebyshev from "./chebyshev.js?v=6975219f7ee5";
import chernoff from "./chernoff.js?v=6975219f7ee5";
import bins from "./bins.js?v=6975219f7ee5";
import martingales from "./martingales.js?v=6975219f7ee5";
import distributions from "./distributions.js?v=6975219f7ee5";
import poisson from "./poisson.js?v=6975219f7ee5";
import highdim from "./highdim.js?v=6975219f7ee5";
import mle from "./mle.js?v=6975219f7ee5";
import bayes from "./bayes.js?v=6975219f7ee5";
import growth from "./growth.js?v=6975219f7ee5";
import sums from "./sums.js?v=6975219f7ee5";
import einequalities from "./einequalities.js?v=6975219f7ee5";
import ineq from "./ineq.js?v=6975219f7ee5";
import walks from "./walks.js?v=6975219f7ee5";
import couplings from "./couplings.js?v=6975219f7ee5";
import spectral from "./spectral.js?v=6975219f7ee5";
import flows from "./flows.js?v=6975219f7ee5";
import expanders from "./expanders.js?v=6975219f7ee5";
import fourier from "./fourier.js?v=6975219f7ee5";
import dft from "./dft.js?v=6975219f7ee5";
import hyper from "./hyper.js?v=6975219f7ee5";
import smallbias from "./smallbias.js?v=6975219f7ee5";
import info from "./info.js?v=6975219f7ee5";
import tv from "./tv.js?v=6975219f7ee5";
import polys from "./polys.js?v=6975219f7ee5";
import codes from "./codes.js?v=6975219f7ee5";
import linearcodes from "./linearcodes.js?v=6975219f7ee5";
import linalg from "./linalg.js?v=6975219f7ee5";
import mwu from "./mwu.js?v=6975219f7ee5";
import sketching from "./sketching.js?v=6975219f7ee5";
import norms from "./norms.js?v=6975219f7ee5";
import lp from "./lp.js?v=6975219f7ee5";
import convex from "./convex.js?v=6975219f7ee5";
import computability from "./computability.js?v=6975219f7ee5";
import npc from "./npc.js?v=6975219f7ee5";
import spacetime from "./spacetime.js?v=6975219f7ee5";
import pcp from "./pcp.js?v=6975219f7ee5";
import hilbert from "./hilbert.js?v=6975219f7ee5";
import qubits from "./qubits.js?v=6975219f7ee5";
import qstates from "./qstates.js?v=6975219f7ee5";
import channels from "./channels.js?v=6975219f7ee5";
import qalgorithms from "./qalgorithms.js?v=6975219f7ee5";
import query from "./query.js?v=6975219f7ee5";
import commcx from "./commcx.js?v=6975219f7ee5";
import finegrained from "./finegrained.js?v=6975219f7ee5";
import games from "./games.js?v=6975219f7ee5";
import stopping from "./stopping.js?v=6975219f7ee5";
import bandits from "./bandits.js?v=6975219f7ee5";
import heaps from "./heaps.js?v=6975219f7ee5";
import searchtrees from "./searchtrees.js?v=6975219f7ee5";
import rangequeries from "./rangequeries.js?v=6975219f7ee5";
import strings from "./strings.js?v=6975219f7ee5";
import structures from "./structures.js?v=6975219f7ee5";
import hashing from "./hashing.js?v=6975219f7ee5";
import compgeom from "./compgeom.js?v=6975219f7ee5";
import vcdim from "./vcdim.js?v=6975219f7ee5";
import epsnets from "./epsnets.js?v=6975219f7ee5";
import pac from "./pac.js?v=6975219f7ee5";
import mechanisms from "./mechanisms.js?v=6975219f7ee5";
import fairdiv from "./fairdiv.js?v=6975219f7ee5";
import randomness from "./randomness.js?v=6975219f7ee5";
import counting from "./counting.js?v=6975219f7ee5";
import tfnp from "./tfnp.js?v=6975219f7ee5";
import online from "./online.js?v=6975219f7ee5";
import parallel from "./parallel.js?v=6975219f7ee5";
import distributed from "./distributed.js?v=6975219f7ee5";

export const AREAS = [
  { id: "asym", name: "Asymptotics & sums" },
  { id: "opt", name: "Linear algebra & optimization" },
  { id: "prob", name: "Probability" },
  { id: "conc", name: "Concentration" },
  { id: "stat", name: "Statistics & information" },
  { id: "four", name: "Fourier analysis" },
  { id: "algebra", name: "Algebra & codes" },
  { id: "graph", name: "Graphs & spectra" },
  { id: "geom", name: "Geometry" },
  { id: "ds", name: "Data structures" },
  { id: "alg", name: "Algorithms & learning" },
  { id: "models", name: "Models of computation" },
  { id: "game", name: "Game theory" },
  { id: "cplx", name: "Complexity & computability" },
  { id: "beyond", name: "Beyond P and NP" },
  { id: "lower", name: "Lower bounds" },
  { id: "quantum", name: "Quantum computing" },
];

export const TOPICS = [
  growth, sums, einequalities, ineq,
  linalg, norms, lp, convex,
  linearity, independence, moments, distributions, averages, poisson, bins,
  markov, chebyshev, chernoff, martingales,
  mle, bayes, info, tv,
  fourier, dft, hyper, smallbias,
  polys, codes, linearcodes,
  walks, couplings, spectral, flows, expanders,
  compgeom, highdim, vcdim, epsnets,
  heaps, searchtrees, structures, rangequeries, strings, hashing, sketching,
  mwu, bandits, stopping, pac,
  online, parallel, distributed,
  games, mechanisms, fairdiv,
  computability, npc, spacetime, pcp,
  randomness, counting, tfnp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
