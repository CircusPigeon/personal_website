// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=3e4bb514ef9f";
import independence from "./independence.js?v=3e4bb514ef9f";
import moments from "./moments.js?v=3e4bb514ef9f";
import averages from "./averages.js?v=3e4bb514ef9f";
import markov from "./markov.js?v=3e4bb514ef9f";
import chebyshev from "./chebyshev.js?v=3e4bb514ef9f";
import chernoff from "./chernoff.js?v=3e4bb514ef9f";
import bins from "./bins.js?v=3e4bb514ef9f";
import martingales from "./martingales.js?v=3e4bb514ef9f";
import distributions from "./distributions.js?v=3e4bb514ef9f";
import poisson from "./poisson.js?v=3e4bb514ef9f";
import highdim from "./highdim.js?v=3e4bb514ef9f";
import mle from "./mle.js?v=3e4bb514ef9f";
import bayes from "./bayes.js?v=3e4bb514ef9f";
import growth from "./growth.js?v=3e4bb514ef9f";
import sums from "./sums.js?v=3e4bb514ef9f";
import einequalities from "./einequalities.js?v=3e4bb514ef9f";
import ineq from "./ineq.js?v=3e4bb514ef9f";
import walks from "./walks.js?v=3e4bb514ef9f";
import spectral from "./spectral.js?v=3e4bb514ef9f";
import fourier from "./fourier.js?v=3e4bb514ef9f";
import dft from "./dft.js?v=3e4bb514ef9f";
import hyper from "./hyper.js?v=3e4bb514ef9f";
import smallbias from "./smallbias.js?v=3e4bb514ef9f";
import info from "./info.js?v=3e4bb514ef9f";
import tv from "./tv.js?v=3e4bb514ef9f";
import polys from "./polys.js?v=3e4bb514ef9f";
import codes from "./codes.js?v=3e4bb514ef9f";
import linalg from "./linalg.js?v=3e4bb514ef9f";
import mwu from "./mwu.js?v=3e4bb514ef9f";
import sketching from "./sketching.js?v=3e4bb514ef9f";
import norms from "./norms.js?v=3e4bb514ef9f";
import lp from "./lp.js?v=3e4bb514ef9f";
import convex from "./convex.js?v=3e4bb514ef9f";
import computability from "./computability.js?v=3e4bb514ef9f";
import npc from "./npc.js?v=3e4bb514ef9f";
import spacetime from "./spacetime.js?v=3e4bb514ef9f";
import pcp from "./pcp.js?v=3e4bb514ef9f";
import hilbert from "./hilbert.js?v=3e4bb514ef9f";
import qubits from "./qubits.js?v=3e4bb514ef9f";
import qstates from "./qstates.js?v=3e4bb514ef9f";
import channels from "./channels.js?v=3e4bb514ef9f";
import qalgorithms from "./qalgorithms.js?v=3e4bb514ef9f";
import query from "./query.js?v=3e4bb514ef9f";
import commcx from "./commcx.js?v=3e4bb514ef9f";
import finegrained from "./finegrained.js?v=3e4bb514ef9f";
import games from "./games.js?v=3e4bb514ef9f";
import stopping from "./stopping.js?v=3e4bb514ef9f";
import bandits from "./bandits.js?v=3e4bb514ef9f";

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
