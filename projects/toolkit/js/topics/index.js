// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=bd58b4de4d01";
import independence from "./independence.js?v=bd58b4de4d01";
import moments from "./moments.js?v=bd58b4de4d01";
import averages from "./averages.js?v=bd58b4de4d01";
import markov from "./markov.js?v=bd58b4de4d01";
import chebyshev from "./chebyshev.js?v=bd58b4de4d01";
import chernoff from "./chernoff.js?v=bd58b4de4d01";
import bins from "./bins.js?v=bd58b4de4d01";
import martingales from "./martingales.js?v=bd58b4de4d01";
import distributions from "./distributions.js?v=bd58b4de4d01";
import poisson from "./poisson.js?v=bd58b4de4d01";
import highdim from "./highdim.js?v=bd58b4de4d01";
import mle from "./mle.js?v=bd58b4de4d01";
import bayes from "./bayes.js?v=bd58b4de4d01";
import growth from "./growth.js?v=bd58b4de4d01";
import sums from "./sums.js?v=bd58b4de4d01";
import einequalities from "./einequalities.js?v=bd58b4de4d01";
import ineq from "./ineq.js?v=bd58b4de4d01";
import walks from "./walks.js?v=bd58b4de4d01";
import spectral from "./spectral.js?v=bd58b4de4d01";
import fourier from "./fourier.js?v=bd58b4de4d01";
import dft from "./dft.js?v=bd58b4de4d01";
import hyper from "./hyper.js?v=bd58b4de4d01";
import smallbias from "./smallbias.js?v=bd58b4de4d01";
import info from "./info.js?v=bd58b4de4d01";
import tv from "./tv.js?v=bd58b4de4d01";
import polys from "./polys.js?v=bd58b4de4d01";
import codes from "./codes.js?v=bd58b4de4d01";
import linalg from "./linalg.js?v=bd58b4de4d01";
import mwu from "./mwu.js?v=bd58b4de4d01";
import sketching from "./sketching.js?v=bd58b4de4d01";
import norms from "./norms.js?v=bd58b4de4d01";
import lp from "./lp.js?v=bd58b4de4d01";
import convex from "./convex.js?v=bd58b4de4d01";
import computability from "./computability.js?v=bd58b4de4d01";
import npc from "./npc.js?v=bd58b4de4d01";
import spacetime from "./spacetime.js?v=bd58b4de4d01";
import pcp from "./pcp.js?v=bd58b4de4d01";
import hilbert from "./hilbert.js?v=bd58b4de4d01";
import qubits from "./qubits.js?v=bd58b4de4d01";
import qstates from "./qstates.js?v=bd58b4de4d01";
import channels from "./channels.js?v=bd58b4de4d01";
import qalgorithms from "./qalgorithms.js?v=bd58b4de4d01";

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
  mwu, sketching,
  linalg, norms, lp, convex,
  computability, npc, spacetime, pcp,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
