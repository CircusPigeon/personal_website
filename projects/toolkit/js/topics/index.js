// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=0daf00d67874";
import markov from "./markov.js?v=0daf00d67874";
import chebyshev from "./chebyshev.js?v=0daf00d67874";
import chernoff from "./chernoff.js?v=0daf00d67874";
import bins from "./bins.js?v=0daf00d67874";
import martingales from "./martingales.js?v=0daf00d67874";
import distributions from "./distributions.js?v=0daf00d67874";
import poisson from "./poisson.js?v=0daf00d67874";
import highdim from "./highdim.js?v=0daf00d67874";
import mle from "./mle.js?v=0daf00d67874";
import bayes from "./bayes.js?v=0daf00d67874";
import growth from "./growth.js?v=0daf00d67874";
import sums from "./sums.js?v=0daf00d67874";
import einequalities from "./einequalities.js?v=0daf00d67874";
import ineq from "./ineq.js?v=0daf00d67874";
import walks from "./walks.js?v=0daf00d67874";
import spectral from "./spectral.js?v=0daf00d67874";
import fourier from "./fourier.js?v=0daf00d67874";
import dft from "./dft.js?v=0daf00d67874";
import hyper from "./hyper.js?v=0daf00d67874";
import smallbias from "./smallbias.js?v=0daf00d67874";
import info from "./info.js?v=0daf00d67874";
import tv from "./tv.js?v=0daf00d67874";
import mwu from "./mwu.js?v=0daf00d67874";
import sketching from "./sketching.js?v=0daf00d67874";
import norms from "./norms.js?v=0daf00d67874";
import lp from "./lp.js?v=0daf00d67874";
import convex from "./convex.js?v=0daf00d67874";
import computability from "./computability.js?v=0daf00d67874";
import npc from "./npc.js?v=0daf00d67874";
import spacetime from "./spacetime.js?v=0daf00d67874";
import pcp from "./pcp.js?v=0daf00d67874";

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
