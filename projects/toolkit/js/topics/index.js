// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=6062a1f3a54a";
import markov from "./markov.js?v=6062a1f3a54a";
import chebyshev from "./chebyshev.js?v=6062a1f3a54a";
import chernoff from "./chernoff.js?v=6062a1f3a54a";
import bins from "./bins.js?v=6062a1f3a54a";
import martingales from "./martingales.js?v=6062a1f3a54a";
import distributions from "./distributions.js?v=6062a1f3a54a";
import poisson from "./poisson.js?v=6062a1f3a54a";
import highdim from "./highdim.js?v=6062a1f3a54a";
import mle from "./mle.js?v=6062a1f3a54a";
import bayes from "./bayes.js?v=6062a1f3a54a";
import growth from "./growth.js?v=6062a1f3a54a";
import sums from "./sums.js?v=6062a1f3a54a";
import einequalities from "./einequalities.js?v=6062a1f3a54a";
import ineq from "./ineq.js?v=6062a1f3a54a";
import walks from "./walks.js?v=6062a1f3a54a";
import spectral from "./spectral.js?v=6062a1f3a54a";
import fourier from "./fourier.js?v=6062a1f3a54a";
import info from "./info.js?v=6062a1f3a54a";
import tv from "./tv.js?v=6062a1f3a54a";
import mwu from "./mwu.js?v=6062a1f3a54a";
import sketching from "./sketching.js?v=6062a1f3a54a";
import norms from "./norms.js?v=6062a1f3a54a";
import lp from "./lp.js?v=6062a1f3a54a";
import convex from "./convex.js?v=6062a1f3a54a";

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
