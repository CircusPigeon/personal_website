// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=ac5c25fe3506";
import independence from "./independence.js?v=ac5c25fe3506";
import moments from "./moments.js?v=ac5c25fe3506";
import averages from "./averages.js?v=ac5c25fe3506";
import markov from "./markov.js?v=ac5c25fe3506";
import chebyshev from "./chebyshev.js?v=ac5c25fe3506";
import chernoff from "./chernoff.js?v=ac5c25fe3506";
import bins from "./bins.js?v=ac5c25fe3506";
import martingales from "./martingales.js?v=ac5c25fe3506";
import distributions from "./distributions.js?v=ac5c25fe3506";
import poisson from "./poisson.js?v=ac5c25fe3506";
import highdim from "./highdim.js?v=ac5c25fe3506";
import mle from "./mle.js?v=ac5c25fe3506";
import bayes from "./bayes.js?v=ac5c25fe3506";
import growth from "./growth.js?v=ac5c25fe3506";
import sums from "./sums.js?v=ac5c25fe3506";
import einequalities from "./einequalities.js?v=ac5c25fe3506";
import ineq from "./ineq.js?v=ac5c25fe3506";
import walks from "./walks.js?v=ac5c25fe3506";
import spectral from "./spectral.js?v=ac5c25fe3506";
import fourier from "./fourier.js?v=ac5c25fe3506";
import dft from "./dft.js?v=ac5c25fe3506";
import hyper from "./hyper.js?v=ac5c25fe3506";
import smallbias from "./smallbias.js?v=ac5c25fe3506";
import info from "./info.js?v=ac5c25fe3506";
import tv from "./tv.js?v=ac5c25fe3506";
import polys from "./polys.js?v=ac5c25fe3506";
import codes from "./codes.js?v=ac5c25fe3506";
import linalg from "./linalg.js?v=ac5c25fe3506";
import mwu from "./mwu.js?v=ac5c25fe3506";
import sketching from "./sketching.js?v=ac5c25fe3506";
import norms from "./norms.js?v=ac5c25fe3506";
import lp from "./lp.js?v=ac5c25fe3506";
import convex from "./convex.js?v=ac5c25fe3506";
import computability from "./computability.js?v=ac5c25fe3506";
import npc from "./npc.js?v=ac5c25fe3506";
import spacetime from "./spacetime.js?v=ac5c25fe3506";
import pcp from "./pcp.js?v=ac5c25fe3506";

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
