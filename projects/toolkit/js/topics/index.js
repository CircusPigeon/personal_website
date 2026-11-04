// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=f8acbc396660";
import independence from "./independence.js?v=f8acbc396660";
import moments from "./moments.js?v=f8acbc396660";
import averages from "./averages.js?v=f8acbc396660";
import markov from "./markov.js?v=f8acbc396660";
import chebyshev from "./chebyshev.js?v=f8acbc396660";
import chernoff from "./chernoff.js?v=f8acbc396660";
import bins from "./bins.js?v=f8acbc396660";
import martingales from "./martingales.js?v=f8acbc396660";
import distributions from "./distributions.js?v=f8acbc396660";
import poisson from "./poisson.js?v=f8acbc396660";
import highdim from "./highdim.js?v=f8acbc396660";
import mle from "./mle.js?v=f8acbc396660";
import bayes from "./bayes.js?v=f8acbc396660";
import growth from "./growth.js?v=f8acbc396660";
import sums from "./sums.js?v=f8acbc396660";
import einequalities from "./einequalities.js?v=f8acbc396660";
import ineq from "./ineq.js?v=f8acbc396660";
import walks from "./walks.js?v=f8acbc396660";
import couplings from "./couplings.js?v=f8acbc396660";
import spectral from "./spectral.js?v=f8acbc396660";
import flows from "./flows.js?v=f8acbc396660";
import expanders from "./expanders.js?v=f8acbc396660";
import fourier from "./fourier.js?v=f8acbc396660";
import dft from "./dft.js?v=f8acbc396660";
import hyper from "./hyper.js?v=f8acbc396660";
import smallbias from "./smallbias.js?v=f8acbc396660";
import info from "./info.js?v=f8acbc396660";
import tv from "./tv.js?v=f8acbc396660";
import polys from "./polys.js?v=f8acbc396660";
import codes from "./codes.js?v=f8acbc396660";
import linearcodes from "./linearcodes.js?v=f8acbc396660";
import linalg from "./linalg.js?v=f8acbc396660";
import mwu from "./mwu.js?v=f8acbc396660";
import sketching from "./sketching.js?v=f8acbc396660";
import norms from "./norms.js?v=f8acbc396660";
import lp from "./lp.js?v=f8acbc396660";
import convex from "./convex.js?v=f8acbc396660";
import computability from "./computability.js?v=f8acbc396660";
import npc from "./npc.js?v=f8acbc396660";
import spacetime from "./spacetime.js?v=f8acbc396660";
import pcp from "./pcp.js?v=f8acbc396660";
import hilbert from "./hilbert.js?v=f8acbc396660";
import qubits from "./qubits.js?v=f8acbc396660";
import qstates from "./qstates.js?v=f8acbc396660";
import channels from "./channels.js?v=f8acbc396660";
import qalgorithms from "./qalgorithms.js?v=f8acbc396660";
import query from "./query.js?v=f8acbc396660";
import commcx from "./commcx.js?v=f8acbc396660";
import finegrained from "./finegrained.js?v=f8acbc396660";
import games from "./games.js?v=f8acbc396660";
import stopping from "./stopping.js?v=f8acbc396660";
import bandits from "./bandits.js?v=f8acbc396660";
import heaps from "./heaps.js?v=f8acbc396660";
import searchtrees from "./searchtrees.js?v=f8acbc396660";
import rangequeries from "./rangequeries.js?v=f8acbc396660";
import strings from "./strings.js?v=f8acbc396660";
import structures from "./structures.js?v=f8acbc396660";
import hashing from "./hashing.js?v=f8acbc396660";
import compgeom from "./compgeom.js?v=f8acbc396660";
import vcdim from "./vcdim.js?v=f8acbc396660";
import epsnets from "./epsnets.js?v=f8acbc396660";
import pac from "./pac.js?v=f8acbc396660";
import mechanisms from "./mechanisms.js?v=f8acbc396660";
import fairdiv from "./fairdiv.js?v=f8acbc396660";
import randomness from "./randomness.js?v=f8acbc396660";
import counting from "./counting.js?v=f8acbc396660";
import tfnp from "./tfnp.js?v=f8acbc396660";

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
  games, mechanisms, fairdiv,
  computability, npc, spacetime, pcp,
  randomness, counting, tfnp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
