// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=51275717aa45";
import independence from "./independence.js?v=51275717aa45";
import moments from "./moments.js?v=51275717aa45";
import averages from "./averages.js?v=51275717aa45";
import markov from "./markov.js?v=51275717aa45";
import chebyshev from "./chebyshev.js?v=51275717aa45";
import chernoff from "./chernoff.js?v=51275717aa45";
import bins from "./bins.js?v=51275717aa45";
import martingales from "./martingales.js?v=51275717aa45";
import distributions from "./distributions.js?v=51275717aa45";
import poisson from "./poisson.js?v=51275717aa45";
import highdim from "./highdim.js?v=51275717aa45";
import mle from "./mle.js?v=51275717aa45";
import bayes from "./bayes.js?v=51275717aa45";
import growth from "./growth.js?v=51275717aa45";
import sums from "./sums.js?v=51275717aa45";
import einequalities from "./einequalities.js?v=51275717aa45";
import ineq from "./ineq.js?v=51275717aa45";
import walks from "./walks.js?v=51275717aa45";
import spectral from "./spectral.js?v=51275717aa45";
import fourier from "./fourier.js?v=51275717aa45";
import dft from "./dft.js?v=51275717aa45";
import hyper from "./hyper.js?v=51275717aa45";
import smallbias from "./smallbias.js?v=51275717aa45";
import info from "./info.js?v=51275717aa45";
import tv from "./tv.js?v=51275717aa45";
import polys from "./polys.js?v=51275717aa45";
import codes from "./codes.js?v=51275717aa45";
import linalg from "./linalg.js?v=51275717aa45";
import mwu from "./mwu.js?v=51275717aa45";
import sketching from "./sketching.js?v=51275717aa45";
import norms from "./norms.js?v=51275717aa45";
import lp from "./lp.js?v=51275717aa45";
import convex from "./convex.js?v=51275717aa45";
import computability from "./computability.js?v=51275717aa45";
import npc from "./npc.js?v=51275717aa45";
import spacetime from "./spacetime.js?v=51275717aa45";
import pcp from "./pcp.js?v=51275717aa45";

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
