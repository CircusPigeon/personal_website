// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=96a6bde64290";
import markov from "./markov.js?v=96a6bde64290";
import chebyshev from "./chebyshev.js?v=96a6bde64290";
import chernoff from "./chernoff.js?v=96a6bde64290";
import bins from "./bins.js?v=96a6bde64290";
import martingales from "./martingales.js?v=96a6bde64290";
import distributions from "./distributions.js?v=96a6bde64290";
import poisson from "./poisson.js?v=96a6bde64290";
import highdim from "./highdim.js?v=96a6bde64290";
import mle from "./mle.js?v=96a6bde64290";
import bayes from "./bayes.js?v=96a6bde64290";
import growth from "./growth.js?v=96a6bde64290";
import sums from "./sums.js?v=96a6bde64290";
import einequalities from "./einequalities.js?v=96a6bde64290";
import walks from "./walks.js?v=96a6bde64290";
import spectral from "./spectral.js?v=96a6bde64290";
import fourier from "./fourier.js?v=96a6bde64290";
import info from "./info.js?v=96a6bde64290";
import tv from "./tv.js?v=96a6bde64290";
import mwu from "./mwu.js?v=96a6bde64290";
import sketching from "./sketching.js?v=96a6bde64290";

export const AREAS = [
  { id: "prob", name: "Probability & concentration" },
  { id: "dist", name: "Distributions & limits" },
  { id: "stat", name: "Estimation & inference" },
  { id: "asym", name: "Asymptotics & sums" },
  { id: "graph", name: "Graphs & spectra" },
  { id: "four", name: "Fourier, information & distances" },
  { id: "alg", name: "Algorithms & learning" },
];

export const TOPICS = [
  linearity, markov, chebyshev, chernoff, bins, martingales,
  distributions, poisson, highdim,
  mle, bayes,
  growth, sums, einequalities,
  walks, spectral,
  fourier, info, tv,
  mwu, sketching,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
