// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=2441fd3f9d58";
import markov from "./markov.js?v=2441fd3f9d58";
import chebyshev from "./chebyshev.js?v=2441fd3f9d58";
import chernoff from "./chernoff.js?v=2441fd3f9d58";
import bins from "./bins.js?v=2441fd3f9d58";
import martingales from "./martingales.js?v=2441fd3f9d58";
import distributions from "./distributions.js?v=2441fd3f9d58";
import poisson from "./poisson.js?v=2441fd3f9d58";
import highdim from "./highdim.js?v=2441fd3f9d58";
import mle from "./mle.js?v=2441fd3f9d58";
import bayes from "./bayes.js?v=2441fd3f9d58";
import growth from "./growth.js?v=2441fd3f9d58";
import sums from "./sums.js?v=2441fd3f9d58";
import einequalities from "./einequalities.js?v=2441fd3f9d58";
import ineq from "./ineq.js?v=2441fd3f9d58";
import walks from "./walks.js?v=2441fd3f9d58";
import spectral from "./spectral.js?v=2441fd3f9d58";
import fourier from "./fourier.js?v=2441fd3f9d58";
import info from "./info.js?v=2441fd3f9d58";
import tv from "./tv.js?v=2441fd3f9d58";
import mwu from "./mwu.js?v=2441fd3f9d58";
import sketching from "./sketching.js?v=2441fd3f9d58";
import norms from "./norms.js?v=2441fd3f9d58";
import lp from "./lp.js?v=2441fd3f9d58";
import convex from "./convex.js?v=2441fd3f9d58";

export const AREAS = [
  { id: "prob", name: "Probability & concentration" },
  { id: "dist", name: "Distributions & limits" },
  { id: "stat", name: "Estimation & inference" },
  { id: "asym", name: "Asymptotics & sums" },
  { id: "graph", name: "Graphs & spectra" },
  { id: "four", name: "Fourier, information & distances" },
  { id: "alg", name: "Algorithms & learning" },
  { id: "opt", name: "Linear algebra & optimization" },
];

export const TOPICS = [
  linearity, markov, chebyshev, chernoff, bins, martingales,
  distributions, poisson, highdim,
  mle, bayes,
  growth, sums, einequalities, ineq,
  walks, spectral,
  fourier, info, tv,
  mwu, sketching,
  norms, lp, convex,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
