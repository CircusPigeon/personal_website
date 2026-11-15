// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=4e31681f51bf";
import independence from "./independence.js?v=4e31681f51bf";
import moments from "./moments.js?v=4e31681f51bf";
import averages from "./averages.js?v=4e31681f51bf";
import markov from "./markov.js?v=4e31681f51bf";
import chebyshev from "./chebyshev.js?v=4e31681f51bf";
import chernoff from "./chernoff.js?v=4e31681f51bf";
import bins from "./bins.js?v=4e31681f51bf";
import martingales from "./martingales.js?v=4e31681f51bf";
import distributions from "./distributions.js?v=4e31681f51bf";
import poisson from "./poisson.js?v=4e31681f51bf";
import highdim from "./highdim.js?v=4e31681f51bf";
import mle from "./mle.js?v=4e31681f51bf";
import bayes from "./bayes.js?v=4e31681f51bf";
import growth from "./growth.js?v=4e31681f51bf";
import sums from "./sums.js?v=4e31681f51bf";
import einequalities from "./einequalities.js?v=4e31681f51bf";
import ineq from "./ineq.js?v=4e31681f51bf";
import walks from "./walks.js?v=4e31681f51bf";
import couplings from "./couplings.js?v=4e31681f51bf";
import spectral from "./spectral.js?v=4e31681f51bf";
import flows from "./flows.js?v=4e31681f51bf";
import expanders from "./expanders.js?v=4e31681f51bf";
import fourier from "./fourier.js?v=4e31681f51bf";
import dft from "./dft.js?v=4e31681f51bf";
import hyper from "./hyper.js?v=4e31681f51bf";
import smallbias from "./smallbias.js?v=4e31681f51bf";
import info from "./info.js?v=4e31681f51bf";
import tv from "./tv.js?v=4e31681f51bf";
import polys from "./polys.js?v=4e31681f51bf";
import codes from "./codes.js?v=4e31681f51bf";
import linearcodes from "./linearcodes.js?v=4e31681f51bf";
import linalg from "./linalg.js?v=4e31681f51bf";
import mwu from "./mwu.js?v=4e31681f51bf";
import sketching from "./sketching.js?v=4e31681f51bf";
import norms from "./norms.js?v=4e31681f51bf";
import lp from "./lp.js?v=4e31681f51bf";
import convex from "./convex.js?v=4e31681f51bf";
import computability from "./computability.js?v=4e31681f51bf";
import npc from "./npc.js?v=4e31681f51bf";
import spacetime from "./spacetime.js?v=4e31681f51bf";
import pcp from "./pcp.js?v=4e31681f51bf";
import hilbert from "./hilbert.js?v=4e31681f51bf";
import qubits from "./qubits.js?v=4e31681f51bf";
import qstates from "./qstates.js?v=4e31681f51bf";
import channels from "./channels.js?v=4e31681f51bf";
import qalgorithms from "./qalgorithms.js?v=4e31681f51bf";
import query from "./query.js?v=4e31681f51bf";
import commcx from "./commcx.js?v=4e31681f51bf";
import finegrained from "./finegrained.js?v=4e31681f51bf";
import games from "./games.js?v=4e31681f51bf";
import stopping from "./stopping.js?v=4e31681f51bf";
import bandits from "./bandits.js?v=4e31681f51bf";
import heaps from "./heaps.js?v=4e31681f51bf";
import searchtrees from "./searchtrees.js?v=4e31681f51bf";
import rangequeries from "./rangequeries.js?v=4e31681f51bf";
import strings from "./strings.js?v=4e31681f51bf";
import structures from "./structures.js?v=4e31681f51bf";
import hashing from "./hashing.js?v=4e31681f51bf";
import compgeom from "./compgeom.js?v=4e31681f51bf";
import vcdim from "./vcdim.js?v=4e31681f51bf";
import epsnets from "./epsnets.js?v=4e31681f51bf";
import pac from "./pac.js?v=4e31681f51bf";
import mechanisms from "./mechanisms.js?v=4e31681f51bf";
import fairdiv from "./fairdiv.js?v=4e31681f51bf";
import randomness from "./randomness.js?v=4e31681f51bf";
import counting from "./counting.js?v=4e31681f51bf";
import tfnp from "./tfnp.js?v=4e31681f51bf";
import online from "./online.js?v=4e31681f51bf";
import parallel from "./parallel.js?v=4e31681f51bf";
import distributed from "./distributed.js?v=4e31681f51bf";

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
