// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=798b15297dfd";
import independence from "./independence.js?v=798b15297dfd";
import moments from "./moments.js?v=798b15297dfd";
import averages from "./averages.js?v=798b15297dfd";
import markov from "./markov.js?v=798b15297dfd";
import chebyshev from "./chebyshev.js?v=798b15297dfd";
import chernoff from "./chernoff.js?v=798b15297dfd";
import bins from "./bins.js?v=798b15297dfd";
import martingales from "./martingales.js?v=798b15297dfd";
import distributions from "./distributions.js?v=798b15297dfd";
import poisson from "./poisson.js?v=798b15297dfd";
import highdim from "./highdim.js?v=798b15297dfd";
import mle from "./mle.js?v=798b15297dfd";
import bayes from "./bayes.js?v=798b15297dfd";
import growth from "./growth.js?v=798b15297dfd";
import sums from "./sums.js?v=798b15297dfd";
import einequalities from "./einequalities.js?v=798b15297dfd";
import ineq from "./ineq.js?v=798b15297dfd";
import walks from "./walks.js?v=798b15297dfd";
import couplings from "./couplings.js?v=798b15297dfd";
import spectral from "./spectral.js?v=798b15297dfd";
import flows from "./flows.js?v=798b15297dfd";
import expanders from "./expanders.js?v=798b15297dfd";
import fourier from "./fourier.js?v=798b15297dfd";
import dft from "./dft.js?v=798b15297dfd";
import hyper from "./hyper.js?v=798b15297dfd";
import smallbias from "./smallbias.js?v=798b15297dfd";
import info from "./info.js?v=798b15297dfd";
import tv from "./tv.js?v=798b15297dfd";
import polys from "./polys.js?v=798b15297dfd";
import codes from "./codes.js?v=798b15297dfd";
import linearcodes from "./linearcodes.js?v=798b15297dfd";
import linalg from "./linalg.js?v=798b15297dfd";
import mwu from "./mwu.js?v=798b15297dfd";
import sketching from "./sketching.js?v=798b15297dfd";
import norms from "./norms.js?v=798b15297dfd";
import lp from "./lp.js?v=798b15297dfd";
import convex from "./convex.js?v=798b15297dfd";
import computability from "./computability.js?v=798b15297dfd";
import npc from "./npc.js?v=798b15297dfd";
import spacetime from "./spacetime.js?v=798b15297dfd";
import pcp from "./pcp.js?v=798b15297dfd";
import hilbert from "./hilbert.js?v=798b15297dfd";
import qubits from "./qubits.js?v=798b15297dfd";
import qstates from "./qstates.js?v=798b15297dfd";
import channels from "./channels.js?v=798b15297dfd";
import qalgorithms from "./qalgorithms.js?v=798b15297dfd";
import query from "./query.js?v=798b15297dfd";
import commcx from "./commcx.js?v=798b15297dfd";
import finegrained from "./finegrained.js?v=798b15297dfd";
import games from "./games.js?v=798b15297dfd";
import stopping from "./stopping.js?v=798b15297dfd";
import bandits from "./bandits.js?v=798b15297dfd";
import structures from "./structures.js?v=798b15297dfd";
import hashing from "./hashing.js?v=798b15297dfd";
import compgeom from "./compgeom.js?v=798b15297dfd";
import vcdim from "./vcdim.js?v=798b15297dfd";
import epsnets from "./epsnets.js?v=798b15297dfd";
import pac from "./pac.js?v=798b15297dfd";
import mechanisms from "./mechanisms.js?v=798b15297dfd";
import fairdiv from "./fairdiv.js?v=798b15297dfd";
import randomness from "./randomness.js?v=798b15297dfd";
import counting from "./counting.js?v=798b15297dfd";
import tfnp from "./tfnp.js?v=798b15297dfd";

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
