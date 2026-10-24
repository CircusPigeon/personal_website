// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=1a1da24d89eb";
import independence from "./independence.js?v=1a1da24d89eb";
import moments from "./moments.js?v=1a1da24d89eb";
import averages from "./averages.js?v=1a1da24d89eb";
import markov from "./markov.js?v=1a1da24d89eb";
import chebyshev from "./chebyshev.js?v=1a1da24d89eb";
import chernoff from "./chernoff.js?v=1a1da24d89eb";
import bins from "./bins.js?v=1a1da24d89eb";
import martingales from "./martingales.js?v=1a1da24d89eb";
import distributions from "./distributions.js?v=1a1da24d89eb";
import poisson from "./poisson.js?v=1a1da24d89eb";
import highdim from "./highdim.js?v=1a1da24d89eb";
import mle from "./mle.js?v=1a1da24d89eb";
import bayes from "./bayes.js?v=1a1da24d89eb";
import growth from "./growth.js?v=1a1da24d89eb";
import sums from "./sums.js?v=1a1da24d89eb";
import einequalities from "./einequalities.js?v=1a1da24d89eb";
import ineq from "./ineq.js?v=1a1da24d89eb";
import walks from "./walks.js?v=1a1da24d89eb";
import spectral from "./spectral.js?v=1a1da24d89eb";
import fourier from "./fourier.js?v=1a1da24d89eb";
import dft from "./dft.js?v=1a1da24d89eb";
import hyper from "./hyper.js?v=1a1da24d89eb";
import smallbias from "./smallbias.js?v=1a1da24d89eb";
import info from "./info.js?v=1a1da24d89eb";
import tv from "./tv.js?v=1a1da24d89eb";
import polys from "./polys.js?v=1a1da24d89eb";
import codes from "./codes.js?v=1a1da24d89eb";
import linalg from "./linalg.js?v=1a1da24d89eb";
import mwu from "./mwu.js?v=1a1da24d89eb";
import sketching from "./sketching.js?v=1a1da24d89eb";
import norms from "./norms.js?v=1a1da24d89eb";
import lp from "./lp.js?v=1a1da24d89eb";
import convex from "./convex.js?v=1a1da24d89eb";
import computability from "./computability.js?v=1a1da24d89eb";
import npc from "./npc.js?v=1a1da24d89eb";
import spacetime from "./spacetime.js?v=1a1da24d89eb";
import pcp from "./pcp.js?v=1a1da24d89eb";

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
