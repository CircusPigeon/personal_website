// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=0c357d3dd2ff";
import independence from "./independence.js?v=0c357d3dd2ff";
import moments from "./moments.js?v=0c357d3dd2ff";
import averages from "./averages.js?v=0c357d3dd2ff";
import markov from "./markov.js?v=0c357d3dd2ff";
import chebyshev from "./chebyshev.js?v=0c357d3dd2ff";
import chernoff from "./chernoff.js?v=0c357d3dd2ff";
import bins from "./bins.js?v=0c357d3dd2ff";
import martingales from "./martingales.js?v=0c357d3dd2ff";
import distributions from "./distributions.js?v=0c357d3dd2ff";
import poisson from "./poisson.js?v=0c357d3dd2ff";
import highdim from "./highdim.js?v=0c357d3dd2ff";
import mle from "./mle.js?v=0c357d3dd2ff";
import bayes from "./bayes.js?v=0c357d3dd2ff";
import growth from "./growth.js?v=0c357d3dd2ff";
import sums from "./sums.js?v=0c357d3dd2ff";
import einequalities from "./einequalities.js?v=0c357d3dd2ff";
import ineq from "./ineq.js?v=0c357d3dd2ff";
import walks from "./walks.js?v=0c357d3dd2ff";
import spectral from "./spectral.js?v=0c357d3dd2ff";
import fourier from "./fourier.js?v=0c357d3dd2ff";
import dft from "./dft.js?v=0c357d3dd2ff";
import hyper from "./hyper.js?v=0c357d3dd2ff";
import smallbias from "./smallbias.js?v=0c357d3dd2ff";
import info from "./info.js?v=0c357d3dd2ff";
import tv from "./tv.js?v=0c357d3dd2ff";
import polys from "./polys.js?v=0c357d3dd2ff";
import codes from "./codes.js?v=0c357d3dd2ff";
import linalg from "./linalg.js?v=0c357d3dd2ff";
import mwu from "./mwu.js?v=0c357d3dd2ff";
import sketching from "./sketching.js?v=0c357d3dd2ff";
import norms from "./norms.js?v=0c357d3dd2ff";
import lp from "./lp.js?v=0c357d3dd2ff";
import convex from "./convex.js?v=0c357d3dd2ff";
import computability from "./computability.js?v=0c357d3dd2ff";
import npc from "./npc.js?v=0c357d3dd2ff";
import spacetime from "./spacetime.js?v=0c357d3dd2ff";
import pcp from "./pcp.js?v=0c357d3dd2ff";
import hilbert from "./hilbert.js?v=0c357d3dd2ff";
import qubits from "./qubits.js?v=0c357d3dd2ff";
import qstates from "./qstates.js?v=0c357d3dd2ff";
import channels from "./channels.js?v=0c357d3dd2ff";
import qalgorithms from "./qalgorithms.js?v=0c357d3dd2ff";
import query from "./query.js?v=0c357d3dd2ff";
import commcx from "./commcx.js?v=0c357d3dd2ff";
import finegrained from "./finegrained.js?v=0c357d3dd2ff";
import games from "./games.js?v=0c357d3dd2ff";
import stopping from "./stopping.js?v=0c357d3dd2ff";
import bandits from "./bandits.js?v=0c357d3dd2ff";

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
