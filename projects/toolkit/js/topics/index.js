// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=bbec36ef6df4";
import markov from "./markov.js?v=bbec36ef6df4";
import chebyshev from "./chebyshev.js?v=bbec36ef6df4";
import chernoff from "./chernoff.js?v=bbec36ef6df4";
import bins from "./bins.js?v=bbec36ef6df4";
import martingales from "./martingales.js?v=bbec36ef6df4";
import distributions from "./distributions.js?v=bbec36ef6df4";
import poisson from "./poisson.js?v=bbec36ef6df4";
import highdim from "./highdim.js?v=bbec36ef6df4";
import mle from "./mle.js?v=bbec36ef6df4";
import bayes from "./bayes.js?v=bbec36ef6df4";
import growth from "./growth.js?v=bbec36ef6df4";
import sums from "./sums.js?v=bbec36ef6df4";
import einequalities from "./einequalities.js?v=bbec36ef6df4";
import ineq from "./ineq.js?v=bbec36ef6df4";
import walks from "./walks.js?v=bbec36ef6df4";
import spectral from "./spectral.js?v=bbec36ef6df4";
import fourier from "./fourier.js?v=bbec36ef6df4";
import info from "./info.js?v=bbec36ef6df4";
import tv from "./tv.js?v=bbec36ef6df4";
import mwu from "./mwu.js?v=bbec36ef6df4";
import sketching from "./sketching.js?v=bbec36ef6df4";
import norms from "./norms.js?v=bbec36ef6df4";
import lp from "./lp.js?v=bbec36ef6df4";
import convex from "./convex.js?v=bbec36ef6df4";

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
