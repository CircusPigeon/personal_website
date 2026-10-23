// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=d4f0b3a368e8";
import markov from "./markov.js?v=d4f0b3a368e8";
import chebyshev from "./chebyshev.js?v=d4f0b3a368e8";
import chernoff from "./chernoff.js?v=d4f0b3a368e8";
import bins from "./bins.js?v=d4f0b3a368e8";
import martingales from "./martingales.js?v=d4f0b3a368e8";
import distributions from "./distributions.js?v=d4f0b3a368e8";
import poisson from "./poisson.js?v=d4f0b3a368e8";
import highdim from "./highdim.js?v=d4f0b3a368e8";
import mle from "./mle.js?v=d4f0b3a368e8";
import bayes from "./bayes.js?v=d4f0b3a368e8";
import growth from "./growth.js?v=d4f0b3a368e8";
import sums from "./sums.js?v=d4f0b3a368e8";
import einequalities from "./einequalities.js?v=d4f0b3a368e8";
import ineq from "./ineq.js?v=d4f0b3a368e8";
import walks from "./walks.js?v=d4f0b3a368e8";
import spectral from "./spectral.js?v=d4f0b3a368e8";
import fourier from "./fourier.js?v=d4f0b3a368e8";
import dft from "./dft.js?v=d4f0b3a368e8";
import hyper from "./hyper.js?v=d4f0b3a368e8";
import smallbias from "./smallbias.js?v=d4f0b3a368e8";
import info from "./info.js?v=d4f0b3a368e8";
import tv from "./tv.js?v=d4f0b3a368e8";
import mwu from "./mwu.js?v=d4f0b3a368e8";
import sketching from "./sketching.js?v=d4f0b3a368e8";
import norms from "./norms.js?v=d4f0b3a368e8";
import lp from "./lp.js?v=d4f0b3a368e8";
import convex from "./convex.js?v=d4f0b3a368e8";
import computability from "./computability.js?v=d4f0b3a368e8";
import npc from "./npc.js?v=d4f0b3a368e8";
import spacetime from "./spacetime.js?v=d4f0b3a368e8";
import pcp from "./pcp.js?v=d4f0b3a368e8";

export const AREAS = [
  { id: "prob", name: "Probability & concentration" },
  { id: "dist", name: "Distributions & limits" },
  { id: "stat", name: "Estimation & inference" },
  { id: "asym", name: "Asymptotics & sums" },
  { id: "graph", name: "Graphs & spectra" },
  { id: "four", name: "Fourier analysis" },
  { id: "info", name: "Information & distances" },
  { id: "alg", name: "Algorithms & learning" },
  { id: "opt", name: "Linear algebra & optimization" },
  { id: "cplx", name: "Complexity & computability" },
];

export const TOPICS = [
  linearity, markov, chebyshev, chernoff, bins, martingales,
  distributions, poisson, highdim,
  mle, bayes,
  growth, sums, einequalities, ineq,
  walks, spectral,
  fourier, dft, hyper, smallbias,
  info, tv,
  mwu, sketching,
  norms, lp, convex,
  computability, npc, spacetime, pcp,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
