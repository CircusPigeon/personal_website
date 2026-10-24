// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=fc38b4110aca";
import independence from "./independence.js?v=fc38b4110aca";
import moments from "./moments.js?v=fc38b4110aca";
import averages from "./averages.js?v=fc38b4110aca";
import markov from "./markov.js?v=fc38b4110aca";
import chebyshev from "./chebyshev.js?v=fc38b4110aca";
import chernoff from "./chernoff.js?v=fc38b4110aca";
import bins from "./bins.js?v=fc38b4110aca";
import martingales from "./martingales.js?v=fc38b4110aca";
import distributions from "./distributions.js?v=fc38b4110aca";
import poisson from "./poisson.js?v=fc38b4110aca";
import highdim from "./highdim.js?v=fc38b4110aca";
import mle from "./mle.js?v=fc38b4110aca";
import bayes from "./bayes.js?v=fc38b4110aca";
import growth from "./growth.js?v=fc38b4110aca";
import sums from "./sums.js?v=fc38b4110aca";
import einequalities from "./einequalities.js?v=fc38b4110aca";
import ineq from "./ineq.js?v=fc38b4110aca";
import walks from "./walks.js?v=fc38b4110aca";
import spectral from "./spectral.js?v=fc38b4110aca";
import fourier from "./fourier.js?v=fc38b4110aca";
import dft from "./dft.js?v=fc38b4110aca";
import hyper from "./hyper.js?v=fc38b4110aca";
import smallbias from "./smallbias.js?v=fc38b4110aca";
import info from "./info.js?v=fc38b4110aca";
import tv from "./tv.js?v=fc38b4110aca";
import polys from "./polys.js?v=fc38b4110aca";
import codes from "./codes.js?v=fc38b4110aca";
import linalg from "./linalg.js?v=fc38b4110aca";
import mwu from "./mwu.js?v=fc38b4110aca";
import sketching from "./sketching.js?v=fc38b4110aca";
import norms from "./norms.js?v=fc38b4110aca";
import lp from "./lp.js?v=fc38b4110aca";
import convex from "./convex.js?v=fc38b4110aca";
import computability from "./computability.js?v=fc38b4110aca";
import npc from "./npc.js?v=fc38b4110aca";
import spacetime from "./spacetime.js?v=fc38b4110aca";
import pcp from "./pcp.js?v=fc38b4110aca";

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
