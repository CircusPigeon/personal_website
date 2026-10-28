// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=db18a110a206";
import independence from "./independence.js?v=db18a110a206";
import moments from "./moments.js?v=db18a110a206";
import averages from "./averages.js?v=db18a110a206";
import markov from "./markov.js?v=db18a110a206";
import chebyshev from "./chebyshev.js?v=db18a110a206";
import chernoff from "./chernoff.js?v=db18a110a206";
import bins from "./bins.js?v=db18a110a206";
import martingales from "./martingales.js?v=db18a110a206";
import distributions from "./distributions.js?v=db18a110a206";
import poisson from "./poisson.js?v=db18a110a206";
import highdim from "./highdim.js?v=db18a110a206";
import mle from "./mle.js?v=db18a110a206";
import bayes from "./bayes.js?v=db18a110a206";
import growth from "./growth.js?v=db18a110a206";
import sums from "./sums.js?v=db18a110a206";
import einequalities from "./einequalities.js?v=db18a110a206";
import ineq from "./ineq.js?v=db18a110a206";
import walks from "./walks.js?v=db18a110a206";
import spectral from "./spectral.js?v=db18a110a206";
import fourier from "./fourier.js?v=db18a110a206";
import dft from "./dft.js?v=db18a110a206";
import hyper from "./hyper.js?v=db18a110a206";
import smallbias from "./smallbias.js?v=db18a110a206";
import info from "./info.js?v=db18a110a206";
import tv from "./tv.js?v=db18a110a206";
import polys from "./polys.js?v=db18a110a206";
import codes from "./codes.js?v=db18a110a206";
import linalg from "./linalg.js?v=db18a110a206";
import mwu from "./mwu.js?v=db18a110a206";
import sketching from "./sketching.js?v=db18a110a206";
import norms from "./norms.js?v=db18a110a206";
import lp from "./lp.js?v=db18a110a206";
import convex from "./convex.js?v=db18a110a206";
import computability from "./computability.js?v=db18a110a206";
import npc from "./npc.js?v=db18a110a206";
import spacetime from "./spacetime.js?v=db18a110a206";
import pcp from "./pcp.js?v=db18a110a206";
import hilbert from "./hilbert.js?v=db18a110a206";
import qubits from "./qubits.js?v=db18a110a206";
import qstates from "./qstates.js?v=db18a110a206";
import channels from "./channels.js?v=db18a110a206";
import qalgorithms from "./qalgorithms.js?v=db18a110a206";
import query from "./query.js?v=db18a110a206";
import commcx from "./commcx.js?v=db18a110a206";
import finegrained from "./finegrained.js?v=db18a110a206";
import games from "./games.js?v=db18a110a206";
import stopping from "./stopping.js?v=db18a110a206";
import bandits from "./bandits.js?v=db18a110a206";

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
