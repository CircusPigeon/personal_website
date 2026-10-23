// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=1c393a4001c2";
import markov from "./markov.js?v=1c393a4001c2";
import chebyshev from "./chebyshev.js?v=1c393a4001c2";
import chernoff from "./chernoff.js?v=1c393a4001c2";
import bins from "./bins.js?v=1c393a4001c2";
import martingales from "./martingales.js?v=1c393a4001c2";
import distributions from "./distributions.js?v=1c393a4001c2";
import poisson from "./poisson.js?v=1c393a4001c2";
import highdim from "./highdim.js?v=1c393a4001c2";
import mle from "./mle.js?v=1c393a4001c2";
import bayes from "./bayes.js?v=1c393a4001c2";
import growth from "./growth.js?v=1c393a4001c2";
import sums from "./sums.js?v=1c393a4001c2";
import einequalities from "./einequalities.js?v=1c393a4001c2";
import ineq from "./ineq.js?v=1c393a4001c2";
import walks from "./walks.js?v=1c393a4001c2";
import spectral from "./spectral.js?v=1c393a4001c2";
import fourier from "./fourier.js?v=1c393a4001c2";
import info from "./info.js?v=1c393a4001c2";
import tv from "./tv.js?v=1c393a4001c2";
import mwu from "./mwu.js?v=1c393a4001c2";
import sketching from "./sketching.js?v=1c393a4001c2";
import norms from "./norms.js?v=1c393a4001c2";
import lp from "./lp.js?v=1c393a4001c2";
import convex from "./convex.js?v=1c393a4001c2";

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
