// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=016794c37b4b";
import independence from "./independence.js?v=016794c37b4b";
import moments from "./moments.js?v=016794c37b4b";
import averages from "./averages.js?v=016794c37b4b";
import markov from "./markov.js?v=016794c37b4b";
import chebyshev from "./chebyshev.js?v=016794c37b4b";
import chernoff from "./chernoff.js?v=016794c37b4b";
import bins from "./bins.js?v=016794c37b4b";
import martingales from "./martingales.js?v=016794c37b4b";
import distributions from "./distributions.js?v=016794c37b4b";
import poisson from "./poisson.js?v=016794c37b4b";
import highdim from "./highdim.js?v=016794c37b4b";
import mle from "./mle.js?v=016794c37b4b";
import bayes from "./bayes.js?v=016794c37b4b";
import growth from "./growth.js?v=016794c37b4b";
import sums from "./sums.js?v=016794c37b4b";
import einequalities from "./einequalities.js?v=016794c37b4b";
import ineq from "./ineq.js?v=016794c37b4b";
import walks from "./walks.js?v=016794c37b4b";
import spectral from "./spectral.js?v=016794c37b4b";
import fourier from "./fourier.js?v=016794c37b4b";
import dft from "./dft.js?v=016794c37b4b";
import hyper from "./hyper.js?v=016794c37b4b";
import smallbias from "./smallbias.js?v=016794c37b4b";
import info from "./info.js?v=016794c37b4b";
import tv from "./tv.js?v=016794c37b4b";
import polys from "./polys.js?v=016794c37b4b";
import codes from "./codes.js?v=016794c37b4b";
import linalg from "./linalg.js?v=016794c37b4b";
import mwu from "./mwu.js?v=016794c37b4b";
import sketching from "./sketching.js?v=016794c37b4b";
import norms from "./norms.js?v=016794c37b4b";
import lp from "./lp.js?v=016794c37b4b";
import convex from "./convex.js?v=016794c37b4b";
import computability from "./computability.js?v=016794c37b4b";
import npc from "./npc.js?v=016794c37b4b";
import spacetime from "./spacetime.js?v=016794c37b4b";
import pcp from "./pcp.js?v=016794c37b4b";
import hilbert from "./hilbert.js?v=016794c37b4b";
import qubits from "./qubits.js?v=016794c37b4b";
import qstates from "./qstates.js?v=016794c37b4b";
import channels from "./channels.js?v=016794c37b4b";
import qalgorithms from "./qalgorithms.js?v=016794c37b4b";
import query from "./query.js?v=016794c37b4b";
import commcx from "./commcx.js?v=016794c37b4b";
import finegrained from "./finegrained.js?v=016794c37b4b";
import games from "./games.js?v=016794c37b4b";
import stopping from "./stopping.js?v=016794c37b4b";
import bandits from "./bandits.js?v=016794c37b4b";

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
