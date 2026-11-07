// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=e86075434947";
import independence from "./independence.js?v=e86075434947";
import moments from "./moments.js?v=e86075434947";
import averages from "./averages.js?v=e86075434947";
import markov from "./markov.js?v=e86075434947";
import chebyshev from "./chebyshev.js?v=e86075434947";
import chernoff from "./chernoff.js?v=e86075434947";
import bins from "./bins.js?v=e86075434947";
import martingales from "./martingales.js?v=e86075434947";
import distributions from "./distributions.js?v=e86075434947";
import poisson from "./poisson.js?v=e86075434947";
import highdim from "./highdim.js?v=e86075434947";
import mle from "./mle.js?v=e86075434947";
import bayes from "./bayes.js?v=e86075434947";
import growth from "./growth.js?v=e86075434947";
import sums from "./sums.js?v=e86075434947";
import einequalities from "./einequalities.js?v=e86075434947";
import ineq from "./ineq.js?v=e86075434947";
import walks from "./walks.js?v=e86075434947";
import couplings from "./couplings.js?v=e86075434947";
import spectral from "./spectral.js?v=e86075434947";
import flows from "./flows.js?v=e86075434947";
import expanders from "./expanders.js?v=e86075434947";
import fourier from "./fourier.js?v=e86075434947";
import dft from "./dft.js?v=e86075434947";
import hyper from "./hyper.js?v=e86075434947";
import smallbias from "./smallbias.js?v=e86075434947";
import info from "./info.js?v=e86075434947";
import tv from "./tv.js?v=e86075434947";
import polys from "./polys.js?v=e86075434947";
import codes from "./codes.js?v=e86075434947";
import linearcodes from "./linearcodes.js?v=e86075434947";
import linalg from "./linalg.js?v=e86075434947";
import mwu from "./mwu.js?v=e86075434947";
import sketching from "./sketching.js?v=e86075434947";
import norms from "./norms.js?v=e86075434947";
import lp from "./lp.js?v=e86075434947";
import convex from "./convex.js?v=e86075434947";
import computability from "./computability.js?v=e86075434947";
import npc from "./npc.js?v=e86075434947";
import spacetime from "./spacetime.js?v=e86075434947";
import pcp from "./pcp.js?v=e86075434947";
import hilbert from "./hilbert.js?v=e86075434947";
import qubits from "./qubits.js?v=e86075434947";
import qstates from "./qstates.js?v=e86075434947";
import channels from "./channels.js?v=e86075434947";
import qalgorithms from "./qalgorithms.js?v=e86075434947";
import query from "./query.js?v=e86075434947";
import commcx from "./commcx.js?v=e86075434947";
import finegrained from "./finegrained.js?v=e86075434947";
import games from "./games.js?v=e86075434947";
import stopping from "./stopping.js?v=e86075434947";
import bandits from "./bandits.js?v=e86075434947";
import heaps from "./heaps.js?v=e86075434947";
import searchtrees from "./searchtrees.js?v=e86075434947";
import rangequeries from "./rangequeries.js?v=e86075434947";
import strings from "./strings.js?v=e86075434947";
import structures from "./structures.js?v=e86075434947";
import hashing from "./hashing.js?v=e86075434947";
import compgeom from "./compgeom.js?v=e86075434947";
import vcdim from "./vcdim.js?v=e86075434947";
import epsnets from "./epsnets.js?v=e86075434947";
import pac from "./pac.js?v=e86075434947";
import mechanisms from "./mechanisms.js?v=e86075434947";
import fairdiv from "./fairdiv.js?v=e86075434947";
import randomness from "./randomness.js?v=e86075434947";
import counting from "./counting.js?v=e86075434947";
import tfnp from "./tfnp.js?v=e86075434947";
import online from "./online.js?v=e86075434947";
import parallel from "./parallel.js?v=e86075434947";
import distributed from "./distributed.js?v=e86075434947";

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
