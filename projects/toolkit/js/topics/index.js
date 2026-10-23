// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=b17bf302f8b5";
import markov from "./markov.js?v=b17bf302f8b5";
import chebyshev from "./chebyshev.js?v=b17bf302f8b5";
import chernoff from "./chernoff.js?v=b17bf302f8b5";
import bins from "./bins.js?v=b17bf302f8b5";
import martingales from "./martingales.js?v=b17bf302f8b5";
import distributions from "./distributions.js?v=b17bf302f8b5";
import poisson from "./poisson.js?v=b17bf302f8b5";
import highdim from "./highdim.js?v=b17bf302f8b5";
import mle from "./mle.js?v=b17bf302f8b5";
import bayes from "./bayes.js?v=b17bf302f8b5";
import growth from "./growth.js?v=b17bf302f8b5";
import sums from "./sums.js?v=b17bf302f8b5";
import einequalities from "./einequalities.js?v=b17bf302f8b5";
import ineq from "./ineq.js?v=b17bf302f8b5";
import walks from "./walks.js?v=b17bf302f8b5";
import spectral from "./spectral.js?v=b17bf302f8b5";
import fourier from "./fourier.js?v=b17bf302f8b5";
import dft from "./dft.js?v=b17bf302f8b5";
import hyper from "./hyper.js?v=b17bf302f8b5";
import smallbias from "./smallbias.js?v=b17bf302f8b5";
import info from "./info.js?v=b17bf302f8b5";
import tv from "./tv.js?v=b17bf302f8b5";
import mwu from "./mwu.js?v=b17bf302f8b5";
import sketching from "./sketching.js?v=b17bf302f8b5";
import norms from "./norms.js?v=b17bf302f8b5";
import lp from "./lp.js?v=b17bf302f8b5";
import convex from "./convex.js?v=b17bf302f8b5";
import computability from "./computability.js?v=b17bf302f8b5";
import npc from "./npc.js?v=b17bf302f8b5";
import spacetime from "./spacetime.js?v=b17bf302f8b5";
import pcp from "./pcp.js?v=b17bf302f8b5";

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
