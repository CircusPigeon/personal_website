// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=79e993ff4059";
import independence from "./independence.js?v=79e993ff4059";
import moments from "./moments.js?v=79e993ff4059";
import averages from "./averages.js?v=79e993ff4059";
import markov from "./markov.js?v=79e993ff4059";
import chebyshev from "./chebyshev.js?v=79e993ff4059";
import chernoff from "./chernoff.js?v=79e993ff4059";
import bins from "./bins.js?v=79e993ff4059";
import martingales from "./martingales.js?v=79e993ff4059";
import distributions from "./distributions.js?v=79e993ff4059";
import poisson from "./poisson.js?v=79e993ff4059";
import highdim from "./highdim.js?v=79e993ff4059";
import mle from "./mle.js?v=79e993ff4059";
import bayes from "./bayes.js?v=79e993ff4059";
import growth from "./growth.js?v=79e993ff4059";
import sums from "./sums.js?v=79e993ff4059";
import einequalities from "./einequalities.js?v=79e993ff4059";
import ineq from "./ineq.js?v=79e993ff4059";
import walks from "./walks.js?v=79e993ff4059";
import spectral from "./spectral.js?v=79e993ff4059";
import fourier from "./fourier.js?v=79e993ff4059";
import dft from "./dft.js?v=79e993ff4059";
import hyper from "./hyper.js?v=79e993ff4059";
import smallbias from "./smallbias.js?v=79e993ff4059";
import info from "./info.js?v=79e993ff4059";
import tv from "./tv.js?v=79e993ff4059";
import polys from "./polys.js?v=79e993ff4059";
import codes from "./codes.js?v=79e993ff4059";
import linalg from "./linalg.js?v=79e993ff4059";
import mwu from "./mwu.js?v=79e993ff4059";
import sketching from "./sketching.js?v=79e993ff4059";
import norms from "./norms.js?v=79e993ff4059";
import lp from "./lp.js?v=79e993ff4059";
import convex from "./convex.js?v=79e993ff4059";
import computability from "./computability.js?v=79e993ff4059";
import npc from "./npc.js?v=79e993ff4059";
import spacetime from "./spacetime.js?v=79e993ff4059";
import pcp from "./pcp.js?v=79e993ff4059";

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
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
