// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=e758dfa0b900";
import independence from "./independence.js?v=e758dfa0b900";
import moments from "./moments.js?v=e758dfa0b900";
import averages from "./averages.js?v=e758dfa0b900";
import markov from "./markov.js?v=e758dfa0b900";
import chebyshev from "./chebyshev.js?v=e758dfa0b900";
import chernoff from "./chernoff.js?v=e758dfa0b900";
import bins from "./bins.js?v=e758dfa0b900";
import martingales from "./martingales.js?v=e758dfa0b900";
import distributions from "./distributions.js?v=e758dfa0b900";
import poisson from "./poisson.js?v=e758dfa0b900";
import highdim from "./highdim.js?v=e758dfa0b900";
import mle from "./mle.js?v=e758dfa0b900";
import bayes from "./bayes.js?v=e758dfa0b900";
import growth from "./growth.js?v=e758dfa0b900";
import sums from "./sums.js?v=e758dfa0b900";
import einequalities from "./einequalities.js?v=e758dfa0b900";
import ineq from "./ineq.js?v=e758dfa0b900";
import walks from "./walks.js?v=e758dfa0b900";
import couplings from "./couplings.js?v=e758dfa0b900";
import spectral from "./spectral.js?v=e758dfa0b900";
import flows from "./flows.js?v=e758dfa0b900";
import expanders from "./expanders.js?v=e758dfa0b900";
import fourier from "./fourier.js?v=e758dfa0b900";
import dft from "./dft.js?v=e758dfa0b900";
import hyper from "./hyper.js?v=e758dfa0b900";
import smallbias from "./smallbias.js?v=e758dfa0b900";
import info from "./info.js?v=e758dfa0b900";
import tv from "./tv.js?v=e758dfa0b900";
import polys from "./polys.js?v=e758dfa0b900";
import codes from "./codes.js?v=e758dfa0b900";
import linearcodes from "./linearcodes.js?v=e758dfa0b900";
import linalg from "./linalg.js?v=e758dfa0b900";
import mwu from "./mwu.js?v=e758dfa0b900";
import sketching from "./sketching.js?v=e758dfa0b900";
import norms from "./norms.js?v=e758dfa0b900";
import lp from "./lp.js?v=e758dfa0b900";
import convex from "./convex.js?v=e758dfa0b900";
import computability from "./computability.js?v=e758dfa0b900";
import npc from "./npc.js?v=e758dfa0b900";
import spacetime from "./spacetime.js?v=e758dfa0b900";
import pcp from "./pcp.js?v=e758dfa0b900";
import hilbert from "./hilbert.js?v=e758dfa0b900";
import qubits from "./qubits.js?v=e758dfa0b900";
import qstates from "./qstates.js?v=e758dfa0b900";
import channels from "./channels.js?v=e758dfa0b900";
import qalgorithms from "./qalgorithms.js?v=e758dfa0b900";
import query from "./query.js?v=e758dfa0b900";
import commcx from "./commcx.js?v=e758dfa0b900";
import finegrained from "./finegrained.js?v=e758dfa0b900";
import games from "./games.js?v=e758dfa0b900";
import stopping from "./stopping.js?v=e758dfa0b900";
import bandits from "./bandits.js?v=e758dfa0b900";
import structures from "./structures.js?v=e758dfa0b900";
import hashing from "./hashing.js?v=e758dfa0b900";
import compgeom from "./compgeom.js?v=e758dfa0b900";
import vcdim from "./vcdim.js?v=e758dfa0b900";
import epsnets from "./epsnets.js?v=e758dfa0b900";
import pac from "./pac.js?v=e758dfa0b900";
import mechanisms from "./mechanisms.js?v=e758dfa0b900";
import fairdiv from "./fairdiv.js?v=e758dfa0b900";
import randomness from "./randomness.js?v=e758dfa0b900";
import counting from "./counting.js?v=e758dfa0b900";
import tfnp from "./tfnp.js?v=e758dfa0b900";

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
