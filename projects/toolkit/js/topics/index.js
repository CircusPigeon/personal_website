// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=88aa540b384f";
import independence from "./independence.js?v=88aa540b384f";
import moments from "./moments.js?v=88aa540b384f";
import averages from "./averages.js?v=88aa540b384f";
import markov from "./markov.js?v=88aa540b384f";
import chebyshev from "./chebyshev.js?v=88aa540b384f";
import chernoff from "./chernoff.js?v=88aa540b384f";
import bins from "./bins.js?v=88aa540b384f";
import martingales from "./martingales.js?v=88aa540b384f";
import distributions from "./distributions.js?v=88aa540b384f";
import poisson from "./poisson.js?v=88aa540b384f";
import highdim from "./highdim.js?v=88aa540b384f";
import mle from "./mle.js?v=88aa540b384f";
import bayes from "./bayes.js?v=88aa540b384f";
import growth from "./growth.js?v=88aa540b384f";
import sums from "./sums.js?v=88aa540b384f";
import einequalities from "./einequalities.js?v=88aa540b384f";
import ineq from "./ineq.js?v=88aa540b384f";
import walks from "./walks.js?v=88aa540b384f";
import spectral from "./spectral.js?v=88aa540b384f";
import fourier from "./fourier.js?v=88aa540b384f";
import dft from "./dft.js?v=88aa540b384f";
import hyper from "./hyper.js?v=88aa540b384f";
import smallbias from "./smallbias.js?v=88aa540b384f";
import info from "./info.js?v=88aa540b384f";
import tv from "./tv.js?v=88aa540b384f";
import polys from "./polys.js?v=88aa540b384f";
import codes from "./codes.js?v=88aa540b384f";
import linalg from "./linalg.js?v=88aa540b384f";
import mwu from "./mwu.js?v=88aa540b384f";
import sketching from "./sketching.js?v=88aa540b384f";
import norms from "./norms.js?v=88aa540b384f";
import lp from "./lp.js?v=88aa540b384f";
import convex from "./convex.js?v=88aa540b384f";
import computability from "./computability.js?v=88aa540b384f";
import npc from "./npc.js?v=88aa540b384f";
import spacetime from "./spacetime.js?v=88aa540b384f";
import pcp from "./pcp.js?v=88aa540b384f";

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
