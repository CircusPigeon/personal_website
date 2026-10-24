// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=fa87f56ff7a6";
import independence from "./independence.js?v=fa87f56ff7a6";
import moments from "./moments.js?v=fa87f56ff7a6";
import averages from "./averages.js?v=fa87f56ff7a6";
import markov from "./markov.js?v=fa87f56ff7a6";
import chebyshev from "./chebyshev.js?v=fa87f56ff7a6";
import chernoff from "./chernoff.js?v=fa87f56ff7a6";
import bins from "./bins.js?v=fa87f56ff7a6";
import martingales from "./martingales.js?v=fa87f56ff7a6";
import distributions from "./distributions.js?v=fa87f56ff7a6";
import poisson from "./poisson.js?v=fa87f56ff7a6";
import highdim from "./highdim.js?v=fa87f56ff7a6";
import mle from "./mle.js?v=fa87f56ff7a6";
import bayes from "./bayes.js?v=fa87f56ff7a6";
import growth from "./growth.js?v=fa87f56ff7a6";
import sums from "./sums.js?v=fa87f56ff7a6";
import einequalities from "./einequalities.js?v=fa87f56ff7a6";
import ineq from "./ineq.js?v=fa87f56ff7a6";
import walks from "./walks.js?v=fa87f56ff7a6";
import spectral from "./spectral.js?v=fa87f56ff7a6";
import fourier from "./fourier.js?v=fa87f56ff7a6";
import dft from "./dft.js?v=fa87f56ff7a6";
import hyper from "./hyper.js?v=fa87f56ff7a6";
import smallbias from "./smallbias.js?v=fa87f56ff7a6";
import info from "./info.js?v=fa87f56ff7a6";
import tv from "./tv.js?v=fa87f56ff7a6";
import polys from "./polys.js?v=fa87f56ff7a6";
import codes from "./codes.js?v=fa87f56ff7a6";
import linalg from "./linalg.js?v=fa87f56ff7a6";
import mwu from "./mwu.js?v=fa87f56ff7a6";
import sketching from "./sketching.js?v=fa87f56ff7a6";
import norms from "./norms.js?v=fa87f56ff7a6";
import lp from "./lp.js?v=fa87f56ff7a6";
import convex from "./convex.js?v=fa87f56ff7a6";
import computability from "./computability.js?v=fa87f56ff7a6";
import npc from "./npc.js?v=fa87f56ff7a6";
import spacetime from "./spacetime.js?v=fa87f56ff7a6";
import pcp from "./pcp.js?v=fa87f56ff7a6";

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
