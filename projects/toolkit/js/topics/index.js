// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=be4c49ae5fd0";
import independence from "./independence.js?v=be4c49ae5fd0";
import moments from "./moments.js?v=be4c49ae5fd0";
import averages from "./averages.js?v=be4c49ae5fd0";
import markov from "./markov.js?v=be4c49ae5fd0";
import chebyshev from "./chebyshev.js?v=be4c49ae5fd0";
import chernoff from "./chernoff.js?v=be4c49ae5fd0";
import bins from "./bins.js?v=be4c49ae5fd0";
import martingales from "./martingales.js?v=be4c49ae5fd0";
import distributions from "./distributions.js?v=be4c49ae5fd0";
import poisson from "./poisson.js?v=be4c49ae5fd0";
import highdim from "./highdim.js?v=be4c49ae5fd0";
import mle from "./mle.js?v=be4c49ae5fd0";
import bayes from "./bayes.js?v=be4c49ae5fd0";
import growth from "./growth.js?v=be4c49ae5fd0";
import sums from "./sums.js?v=be4c49ae5fd0";
import einequalities from "./einequalities.js?v=be4c49ae5fd0";
import ineq from "./ineq.js?v=be4c49ae5fd0";
import walks from "./walks.js?v=be4c49ae5fd0";
import spectral from "./spectral.js?v=be4c49ae5fd0";
import fourier from "./fourier.js?v=be4c49ae5fd0";
import dft from "./dft.js?v=be4c49ae5fd0";
import hyper from "./hyper.js?v=be4c49ae5fd0";
import smallbias from "./smallbias.js?v=be4c49ae5fd0";
import info from "./info.js?v=be4c49ae5fd0";
import tv from "./tv.js?v=be4c49ae5fd0";
import polys from "./polys.js?v=be4c49ae5fd0";
import codes from "./codes.js?v=be4c49ae5fd0";
import linalg from "./linalg.js?v=be4c49ae5fd0";
import mwu from "./mwu.js?v=be4c49ae5fd0";
import sketching from "./sketching.js?v=be4c49ae5fd0";
import norms from "./norms.js?v=be4c49ae5fd0";
import lp from "./lp.js?v=be4c49ae5fd0";
import convex from "./convex.js?v=be4c49ae5fd0";
import computability from "./computability.js?v=be4c49ae5fd0";
import npc from "./npc.js?v=be4c49ae5fd0";
import spacetime from "./spacetime.js?v=be4c49ae5fd0";
import pcp from "./pcp.js?v=be4c49ae5fd0";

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
