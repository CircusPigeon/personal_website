// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=cdeb9a6009d0";
import markov from "./markov.js?v=cdeb9a6009d0";
import chebyshev from "./chebyshev.js?v=cdeb9a6009d0";
import chernoff from "./chernoff.js?v=cdeb9a6009d0";
import bins from "./bins.js?v=cdeb9a6009d0";
import martingales from "./martingales.js?v=cdeb9a6009d0";
import distributions from "./distributions.js?v=cdeb9a6009d0";
import poisson from "./poisson.js?v=cdeb9a6009d0";
import highdim from "./highdim.js?v=cdeb9a6009d0";
import mle from "./mle.js?v=cdeb9a6009d0";
import bayes from "./bayes.js?v=cdeb9a6009d0";
import growth from "./growth.js?v=cdeb9a6009d0";
import sums from "./sums.js?v=cdeb9a6009d0";
import einequalities from "./einequalities.js?v=cdeb9a6009d0";
import ineq from "./ineq.js?v=cdeb9a6009d0";
import walks from "./walks.js?v=cdeb9a6009d0";
import spectral from "./spectral.js?v=cdeb9a6009d0";
import fourier from "./fourier.js?v=cdeb9a6009d0";
import dft from "./dft.js?v=cdeb9a6009d0";
import hyper from "./hyper.js?v=cdeb9a6009d0";
import smallbias from "./smallbias.js?v=cdeb9a6009d0";
import info from "./info.js?v=cdeb9a6009d0";
import tv from "./tv.js?v=cdeb9a6009d0";
import mwu from "./mwu.js?v=cdeb9a6009d0";
import sketching from "./sketching.js?v=cdeb9a6009d0";
import norms from "./norms.js?v=cdeb9a6009d0";
import lp from "./lp.js?v=cdeb9a6009d0";
import convex from "./convex.js?v=cdeb9a6009d0";
import computability from "./computability.js?v=cdeb9a6009d0";
import npc from "./npc.js?v=cdeb9a6009d0";
import spacetime from "./spacetime.js?v=cdeb9a6009d0";
import pcp from "./pcp.js?v=cdeb9a6009d0";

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
