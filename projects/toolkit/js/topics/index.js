// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=b7d6d1450694";
import independence from "./independence.js?v=b7d6d1450694";
import moments from "./moments.js?v=b7d6d1450694";
import averages from "./averages.js?v=b7d6d1450694";
import markov from "./markov.js?v=b7d6d1450694";
import chebyshev from "./chebyshev.js?v=b7d6d1450694";
import chernoff from "./chernoff.js?v=b7d6d1450694";
import bins from "./bins.js?v=b7d6d1450694";
import martingales from "./martingales.js?v=b7d6d1450694";
import distributions from "./distributions.js?v=b7d6d1450694";
import poisson from "./poisson.js?v=b7d6d1450694";
import highdim from "./highdim.js?v=b7d6d1450694";
import mle from "./mle.js?v=b7d6d1450694";
import bayes from "./bayes.js?v=b7d6d1450694";
import growth from "./growth.js?v=b7d6d1450694";
import sums from "./sums.js?v=b7d6d1450694";
import einequalities from "./einequalities.js?v=b7d6d1450694";
import ineq from "./ineq.js?v=b7d6d1450694";
import walks from "./walks.js?v=b7d6d1450694";
import couplings from "./couplings.js?v=b7d6d1450694";
import spectral from "./spectral.js?v=b7d6d1450694";
import flows from "./flows.js?v=b7d6d1450694";
import expanders from "./expanders.js?v=b7d6d1450694";
import fourier from "./fourier.js?v=b7d6d1450694";
import dft from "./dft.js?v=b7d6d1450694";
import hyper from "./hyper.js?v=b7d6d1450694";
import smallbias from "./smallbias.js?v=b7d6d1450694";
import info from "./info.js?v=b7d6d1450694";
import tv from "./tv.js?v=b7d6d1450694";
import polys from "./polys.js?v=b7d6d1450694";
import codes from "./codes.js?v=b7d6d1450694";
import linearcodes from "./linearcodes.js?v=b7d6d1450694";
import linalg from "./linalg.js?v=b7d6d1450694";
import mwu from "./mwu.js?v=b7d6d1450694";
import sketching from "./sketching.js?v=b7d6d1450694";
import norms from "./norms.js?v=b7d6d1450694";
import lp from "./lp.js?v=b7d6d1450694";
import convex from "./convex.js?v=b7d6d1450694";
import computability from "./computability.js?v=b7d6d1450694";
import npc from "./npc.js?v=b7d6d1450694";
import spacetime from "./spacetime.js?v=b7d6d1450694";
import pcp from "./pcp.js?v=b7d6d1450694";
import hilbert from "./hilbert.js?v=b7d6d1450694";
import qubits from "./qubits.js?v=b7d6d1450694";
import qstates from "./qstates.js?v=b7d6d1450694";
import channels from "./channels.js?v=b7d6d1450694";
import qalgorithms from "./qalgorithms.js?v=b7d6d1450694";
import query from "./query.js?v=b7d6d1450694";
import commcx from "./commcx.js?v=b7d6d1450694";
import finegrained from "./finegrained.js?v=b7d6d1450694";
import games from "./games.js?v=b7d6d1450694";
import stopping from "./stopping.js?v=b7d6d1450694";
import bandits from "./bandits.js?v=b7d6d1450694";
import heaps from "./heaps.js?v=b7d6d1450694";
import searchtrees from "./searchtrees.js?v=b7d6d1450694";
import rangequeries from "./rangequeries.js?v=b7d6d1450694";
import strings from "./strings.js?v=b7d6d1450694";
import structures from "./structures.js?v=b7d6d1450694";
import hashing from "./hashing.js?v=b7d6d1450694";
import compgeom from "./compgeom.js?v=b7d6d1450694";
import vcdim from "./vcdim.js?v=b7d6d1450694";
import epsnets from "./epsnets.js?v=b7d6d1450694";
import pac from "./pac.js?v=b7d6d1450694";
import mechanisms from "./mechanisms.js?v=b7d6d1450694";
import fairdiv from "./fairdiv.js?v=b7d6d1450694";
import randomness from "./randomness.js?v=b7d6d1450694";
import counting from "./counting.js?v=b7d6d1450694";
import tfnp from "./tfnp.js?v=b7d6d1450694";
import online from "./online.js?v=b7d6d1450694";
import parallel from "./parallel.js?v=b7d6d1450694";
import distributed from "./distributed.js?v=b7d6d1450694";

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
