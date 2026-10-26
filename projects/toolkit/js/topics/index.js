// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=92b1660ac5ce";
import independence from "./independence.js?v=92b1660ac5ce";
import moments from "./moments.js?v=92b1660ac5ce";
import averages from "./averages.js?v=92b1660ac5ce";
import markov from "./markov.js?v=92b1660ac5ce";
import chebyshev from "./chebyshev.js?v=92b1660ac5ce";
import chernoff from "./chernoff.js?v=92b1660ac5ce";
import bins from "./bins.js?v=92b1660ac5ce";
import martingales from "./martingales.js?v=92b1660ac5ce";
import distributions from "./distributions.js?v=92b1660ac5ce";
import poisson from "./poisson.js?v=92b1660ac5ce";
import highdim from "./highdim.js?v=92b1660ac5ce";
import mle from "./mle.js?v=92b1660ac5ce";
import bayes from "./bayes.js?v=92b1660ac5ce";
import growth from "./growth.js?v=92b1660ac5ce";
import sums from "./sums.js?v=92b1660ac5ce";
import einequalities from "./einequalities.js?v=92b1660ac5ce";
import ineq from "./ineq.js?v=92b1660ac5ce";
import walks from "./walks.js?v=92b1660ac5ce";
import spectral from "./spectral.js?v=92b1660ac5ce";
import fourier from "./fourier.js?v=92b1660ac5ce";
import dft from "./dft.js?v=92b1660ac5ce";
import hyper from "./hyper.js?v=92b1660ac5ce";
import smallbias from "./smallbias.js?v=92b1660ac5ce";
import info from "./info.js?v=92b1660ac5ce";
import tv from "./tv.js?v=92b1660ac5ce";
import polys from "./polys.js?v=92b1660ac5ce";
import codes from "./codes.js?v=92b1660ac5ce";
import linalg from "./linalg.js?v=92b1660ac5ce";
import mwu from "./mwu.js?v=92b1660ac5ce";
import sketching from "./sketching.js?v=92b1660ac5ce";
import norms from "./norms.js?v=92b1660ac5ce";
import lp from "./lp.js?v=92b1660ac5ce";
import convex from "./convex.js?v=92b1660ac5ce";
import computability from "./computability.js?v=92b1660ac5ce";
import npc from "./npc.js?v=92b1660ac5ce";
import spacetime from "./spacetime.js?v=92b1660ac5ce";
import pcp from "./pcp.js?v=92b1660ac5ce";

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
