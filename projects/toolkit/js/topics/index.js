// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=312ace1f50c3";
import independence from "./independence.js?v=312ace1f50c3";
import moments from "./moments.js?v=312ace1f50c3";
import averages from "./averages.js?v=312ace1f50c3";
import markov from "./markov.js?v=312ace1f50c3";
import chebyshev from "./chebyshev.js?v=312ace1f50c3";
import chernoff from "./chernoff.js?v=312ace1f50c3";
import bins from "./bins.js?v=312ace1f50c3";
import martingales from "./martingales.js?v=312ace1f50c3";
import distributions from "./distributions.js?v=312ace1f50c3";
import poisson from "./poisson.js?v=312ace1f50c3";
import highdim from "./highdim.js?v=312ace1f50c3";
import mle from "./mle.js?v=312ace1f50c3";
import bayes from "./bayes.js?v=312ace1f50c3";
import growth from "./growth.js?v=312ace1f50c3";
import sums from "./sums.js?v=312ace1f50c3";
import einequalities from "./einequalities.js?v=312ace1f50c3";
import ineq from "./ineq.js?v=312ace1f50c3";
import walks from "./walks.js?v=312ace1f50c3";
import couplings from "./couplings.js?v=312ace1f50c3";
import spectral from "./spectral.js?v=312ace1f50c3";
import flows from "./flows.js?v=312ace1f50c3";
import expanders from "./expanders.js?v=312ace1f50c3";
import fourier from "./fourier.js?v=312ace1f50c3";
import dft from "./dft.js?v=312ace1f50c3";
import hyper from "./hyper.js?v=312ace1f50c3";
import smallbias from "./smallbias.js?v=312ace1f50c3";
import info from "./info.js?v=312ace1f50c3";
import tv from "./tv.js?v=312ace1f50c3";
import polys from "./polys.js?v=312ace1f50c3";
import codes from "./codes.js?v=312ace1f50c3";
import linalg from "./linalg.js?v=312ace1f50c3";
import mwu from "./mwu.js?v=312ace1f50c3";
import sketching from "./sketching.js?v=312ace1f50c3";
import norms from "./norms.js?v=312ace1f50c3";
import lp from "./lp.js?v=312ace1f50c3";
import convex from "./convex.js?v=312ace1f50c3";
import computability from "./computability.js?v=312ace1f50c3";
import npc from "./npc.js?v=312ace1f50c3";
import spacetime from "./spacetime.js?v=312ace1f50c3";
import pcp from "./pcp.js?v=312ace1f50c3";
import hilbert from "./hilbert.js?v=312ace1f50c3";
import qubits from "./qubits.js?v=312ace1f50c3";
import qstates from "./qstates.js?v=312ace1f50c3";
import channels from "./channels.js?v=312ace1f50c3";
import qalgorithms from "./qalgorithms.js?v=312ace1f50c3";
import query from "./query.js?v=312ace1f50c3";
import commcx from "./commcx.js?v=312ace1f50c3";
import finegrained from "./finegrained.js?v=312ace1f50c3";
import games from "./games.js?v=312ace1f50c3";
import stopping from "./stopping.js?v=312ace1f50c3";
import bandits from "./bandits.js?v=312ace1f50c3";
import structures from "./structures.js?v=312ace1f50c3";
import hashing from "./hashing.js?v=312ace1f50c3";
import compgeom from "./compgeom.js?v=312ace1f50c3";
import vcdim from "./vcdim.js?v=312ace1f50c3";
import epsnets from "./epsnets.js?v=312ace1f50c3";

export const AREAS = [
  { id: "prob", name: "Probability basics" },
  { id: "conc", name: "Concentration" },
  { id: "dist", name: "Distributions & limits" },
  { id: "stat", name: "Estimation & inference" },
  { id: "asym", name: "Asymptotics & sums" },
  { id: "graph", name: "Graphs & spectra" },
  { id: "four", name: "Fourier analysis" },
  { id: "info", name: "Information & distances" },
  { id: "algebra", name: "Algebra & codes" },
  { id: "alg", name: "Algorithms & learning" },
  { id: "ds", name: "Data structures" },
  { id: "geom", name: "Geometry" },
  { id: "opt", name: "Linear algebra & optimization" },
  { id: "cplx", name: "Complexity & computability" },
  { id: "lower", name: "Lower bounds" },
  { id: "quantum", name: "Quantum computing" },
];

export const TOPICS = [
  linearity, independence, moments, averages, bins,
  markov, chebyshev, chernoff, martingales,
  distributions, poisson,
  mle, bayes,
  growth, sums, einequalities, ineq,
  walks, couplings, spectral, flows, expanders,
  fourier, dft, hyper, smallbias,
  info, tv,
  polys, codes,
  mwu, bandits, stopping, games,
  structures, hashing, sketching,
  compgeom, highdim, vcdim, epsnets,
  linalg, norms, lp, convex,
  computability, npc, spacetime, pcp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
