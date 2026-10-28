// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=33c6ede383d0";
import independence from "./independence.js?v=33c6ede383d0";
import moments from "./moments.js?v=33c6ede383d0";
import averages from "./averages.js?v=33c6ede383d0";
import markov from "./markov.js?v=33c6ede383d0";
import chebyshev from "./chebyshev.js?v=33c6ede383d0";
import chernoff from "./chernoff.js?v=33c6ede383d0";
import bins from "./bins.js?v=33c6ede383d0";
import martingales from "./martingales.js?v=33c6ede383d0";
import distributions from "./distributions.js?v=33c6ede383d0";
import poisson from "./poisson.js?v=33c6ede383d0";
import highdim from "./highdim.js?v=33c6ede383d0";
import mle from "./mle.js?v=33c6ede383d0";
import bayes from "./bayes.js?v=33c6ede383d0";
import growth from "./growth.js?v=33c6ede383d0";
import sums from "./sums.js?v=33c6ede383d0";
import einequalities from "./einequalities.js?v=33c6ede383d0";
import ineq from "./ineq.js?v=33c6ede383d0";
import walks from "./walks.js?v=33c6ede383d0";
import spectral from "./spectral.js?v=33c6ede383d0";
import fourier from "./fourier.js?v=33c6ede383d0";
import dft from "./dft.js?v=33c6ede383d0";
import hyper from "./hyper.js?v=33c6ede383d0";
import smallbias from "./smallbias.js?v=33c6ede383d0";
import info from "./info.js?v=33c6ede383d0";
import tv from "./tv.js?v=33c6ede383d0";
import polys from "./polys.js?v=33c6ede383d0";
import codes from "./codes.js?v=33c6ede383d0";
import linalg from "./linalg.js?v=33c6ede383d0";
import mwu from "./mwu.js?v=33c6ede383d0";
import sketching from "./sketching.js?v=33c6ede383d0";
import norms from "./norms.js?v=33c6ede383d0";
import lp from "./lp.js?v=33c6ede383d0";
import convex from "./convex.js?v=33c6ede383d0";
import computability from "./computability.js?v=33c6ede383d0";
import npc from "./npc.js?v=33c6ede383d0";
import spacetime from "./spacetime.js?v=33c6ede383d0";
import pcp from "./pcp.js?v=33c6ede383d0";
import hilbert from "./hilbert.js?v=33c6ede383d0";
import qubits from "./qubits.js?v=33c6ede383d0";
import qstates from "./qstates.js?v=33c6ede383d0";
import channels from "./channels.js?v=33c6ede383d0";
import qalgorithms from "./qalgorithms.js?v=33c6ede383d0";
import query from "./query.js?v=33c6ede383d0";
import commcx from "./commcx.js?v=33c6ede383d0";
import finegrained from "./finegrained.js?v=33c6ede383d0";
import games from "./games.js?v=33c6ede383d0";
import stopping from "./stopping.js?v=33c6ede383d0";
import bandits from "./bandits.js?v=33c6ede383d0";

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
  { id: "opt", name: "Linear algebra & optimization" },
  { id: "cplx", name: "Complexity & computability" },
  { id: "lower", name: "Lower bounds" },
  { id: "quantum", name: "Quantum computing" },
];

export const TOPICS = [
  linearity, independence, moments, averages, bins,
  markov, chebyshev, chernoff, martingales,
  distributions, poisson, highdim,
  mle, bayes,
  growth, sums, einequalities, ineq,
  walks, spectral,
  fourier, dft, hyper, smallbias,
  info, tv,
  polys, codes,
  mwu, bandits, stopping, games, sketching,
  linalg, norms, lp, convex,
  computability, npc, spacetime, pcp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
