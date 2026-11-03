// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=4d2ba9affb8a";
import independence from "./independence.js?v=4d2ba9affb8a";
import moments from "./moments.js?v=4d2ba9affb8a";
import averages from "./averages.js?v=4d2ba9affb8a";
import markov from "./markov.js?v=4d2ba9affb8a";
import chebyshev from "./chebyshev.js?v=4d2ba9affb8a";
import chernoff from "./chernoff.js?v=4d2ba9affb8a";
import bins from "./bins.js?v=4d2ba9affb8a";
import martingales from "./martingales.js?v=4d2ba9affb8a";
import distributions from "./distributions.js?v=4d2ba9affb8a";
import poisson from "./poisson.js?v=4d2ba9affb8a";
import highdim from "./highdim.js?v=4d2ba9affb8a";
import mle from "./mle.js?v=4d2ba9affb8a";
import bayes from "./bayes.js?v=4d2ba9affb8a";
import growth from "./growth.js?v=4d2ba9affb8a";
import sums from "./sums.js?v=4d2ba9affb8a";
import einequalities from "./einequalities.js?v=4d2ba9affb8a";
import ineq from "./ineq.js?v=4d2ba9affb8a";
import walks from "./walks.js?v=4d2ba9affb8a";
import couplings from "./couplings.js?v=4d2ba9affb8a";
import spectral from "./spectral.js?v=4d2ba9affb8a";
import flows from "./flows.js?v=4d2ba9affb8a";
import expanders from "./expanders.js?v=4d2ba9affb8a";
import fourier from "./fourier.js?v=4d2ba9affb8a";
import dft from "./dft.js?v=4d2ba9affb8a";
import hyper from "./hyper.js?v=4d2ba9affb8a";
import smallbias from "./smallbias.js?v=4d2ba9affb8a";
import info from "./info.js?v=4d2ba9affb8a";
import tv from "./tv.js?v=4d2ba9affb8a";
import polys from "./polys.js?v=4d2ba9affb8a";
import codes from "./codes.js?v=4d2ba9affb8a";
import linearcodes from "./linearcodes.js?v=4d2ba9affb8a";
import linalg from "./linalg.js?v=4d2ba9affb8a";
import mwu from "./mwu.js?v=4d2ba9affb8a";
import sketching from "./sketching.js?v=4d2ba9affb8a";
import norms from "./norms.js?v=4d2ba9affb8a";
import lp from "./lp.js?v=4d2ba9affb8a";
import convex from "./convex.js?v=4d2ba9affb8a";
import computability from "./computability.js?v=4d2ba9affb8a";
import npc from "./npc.js?v=4d2ba9affb8a";
import spacetime from "./spacetime.js?v=4d2ba9affb8a";
import pcp from "./pcp.js?v=4d2ba9affb8a";
import hilbert from "./hilbert.js?v=4d2ba9affb8a";
import qubits from "./qubits.js?v=4d2ba9affb8a";
import qstates from "./qstates.js?v=4d2ba9affb8a";
import channels from "./channels.js?v=4d2ba9affb8a";
import qalgorithms from "./qalgorithms.js?v=4d2ba9affb8a";
import query from "./query.js?v=4d2ba9affb8a";
import commcx from "./commcx.js?v=4d2ba9affb8a";
import finegrained from "./finegrained.js?v=4d2ba9affb8a";
import games from "./games.js?v=4d2ba9affb8a";
import stopping from "./stopping.js?v=4d2ba9affb8a";
import bandits from "./bandits.js?v=4d2ba9affb8a";
import structures from "./structures.js?v=4d2ba9affb8a";
import hashing from "./hashing.js?v=4d2ba9affb8a";
import compgeom from "./compgeom.js?v=4d2ba9affb8a";
import vcdim from "./vcdim.js?v=4d2ba9affb8a";
import epsnets from "./epsnets.js?v=4d2ba9affb8a";
import pac from "./pac.js?v=4d2ba9affb8a";
import mechanisms from "./mechanisms.js?v=4d2ba9affb8a";
import fairdiv from "./fairdiv.js?v=4d2ba9affb8a";
import randomness from "./randomness.js?v=4d2ba9affb8a";
import counting from "./counting.js?v=4d2ba9affb8a";
import tfnp from "./tfnp.js?v=4d2ba9affb8a";

export const AREAS = [
  { id: "asym", name: "Asymptotics & sums" },
  { id: "opt", name: "Linear algebra & optimization" },
  { id: "prob", name: "Probability basics" },
  { id: "dist", name: "Distributions & limits" },
  { id: "conc", name: "Concentration" },
  { id: "stat", name: "Estimation & inference" },
  { id: "info", name: "Information & distances" },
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
  linearity, independence, moments, averages, bins,
  distributions, poisson,
  markov, chebyshev, chernoff, martingales,
  mle, bayes,
  info, tv,
  fourier, dft, hyper, smallbias,
  polys, codes, linearcodes,
  walks, couplings, spectral, flows, expanders,
  compgeom, highdim, vcdim, epsnets,
  structures, hashing, sketching,
  mwu, bandits, stopping, pac,
  games, mechanisms, fairdiv,
  computability, npc, spacetime, pcp,
  randomness, counting, tfnp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
