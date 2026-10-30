// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=1a05cd696a3f";
import independence from "./independence.js?v=1a05cd696a3f";
import moments from "./moments.js?v=1a05cd696a3f";
import averages from "./averages.js?v=1a05cd696a3f";
import markov from "./markov.js?v=1a05cd696a3f";
import chebyshev from "./chebyshev.js?v=1a05cd696a3f";
import chernoff from "./chernoff.js?v=1a05cd696a3f";
import bins from "./bins.js?v=1a05cd696a3f";
import martingales from "./martingales.js?v=1a05cd696a3f";
import distributions from "./distributions.js?v=1a05cd696a3f";
import poisson from "./poisson.js?v=1a05cd696a3f";
import highdim from "./highdim.js?v=1a05cd696a3f";
import mle from "./mle.js?v=1a05cd696a3f";
import bayes from "./bayes.js?v=1a05cd696a3f";
import growth from "./growth.js?v=1a05cd696a3f";
import sums from "./sums.js?v=1a05cd696a3f";
import einequalities from "./einequalities.js?v=1a05cd696a3f";
import ineq from "./ineq.js?v=1a05cd696a3f";
import walks from "./walks.js?v=1a05cd696a3f";
import spectral from "./spectral.js?v=1a05cd696a3f";
import flows from "./flows.js?v=1a05cd696a3f";
import expanders from "./expanders.js?v=1a05cd696a3f";
import fourier from "./fourier.js?v=1a05cd696a3f";
import dft from "./dft.js?v=1a05cd696a3f";
import hyper from "./hyper.js?v=1a05cd696a3f";
import smallbias from "./smallbias.js?v=1a05cd696a3f";
import info from "./info.js?v=1a05cd696a3f";
import tv from "./tv.js?v=1a05cd696a3f";
import polys from "./polys.js?v=1a05cd696a3f";
import codes from "./codes.js?v=1a05cd696a3f";
import linalg from "./linalg.js?v=1a05cd696a3f";
import mwu from "./mwu.js?v=1a05cd696a3f";
import sketching from "./sketching.js?v=1a05cd696a3f";
import norms from "./norms.js?v=1a05cd696a3f";
import lp from "./lp.js?v=1a05cd696a3f";
import convex from "./convex.js?v=1a05cd696a3f";
import computability from "./computability.js?v=1a05cd696a3f";
import npc from "./npc.js?v=1a05cd696a3f";
import spacetime from "./spacetime.js?v=1a05cd696a3f";
import pcp from "./pcp.js?v=1a05cd696a3f";
import hilbert from "./hilbert.js?v=1a05cd696a3f";
import qubits from "./qubits.js?v=1a05cd696a3f";
import qstates from "./qstates.js?v=1a05cd696a3f";
import channels from "./channels.js?v=1a05cd696a3f";
import qalgorithms from "./qalgorithms.js?v=1a05cd696a3f";
import query from "./query.js?v=1a05cd696a3f";
import commcx from "./commcx.js?v=1a05cd696a3f";
import finegrained from "./finegrained.js?v=1a05cd696a3f";
import games from "./games.js?v=1a05cd696a3f";
import stopping from "./stopping.js?v=1a05cd696a3f";
import bandits from "./bandits.js?v=1a05cd696a3f";
import structures from "./structures.js?v=1a05cd696a3f";
import hashing from "./hashing.js?v=1a05cd696a3f";
import compgeom from "./compgeom.js?v=1a05cd696a3f";
import vcdim from "./vcdim.js?v=1a05cd696a3f";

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
  { id: "ds", name: "Data structures" },
  { id: "geom", name: "Geometry" },
  { id: "opt", name: "Linear algebra & optimization" },
  { id: "cplx", name: "Complexity & computability" },
  { id: "lower", name: "Lower bounds" },
  { id: "quantum", name: "Quantum computing" },
];

export const TOPICS = [
  linearity, independence, moments, averages, bins,
  markov, chebyshev, chernoff, martingales,
  distributions, poisson, highdim,
  mle, bayes,
  growth, sums, einequalities, ineq,
  walks, spectral, flows, expanders,
  fourier, dft, hyper, smallbias,
  info, tv,
  polys, codes,
  mwu, bandits, stopping, games,
  structures, hashing, sketching,
  compgeom, vcdim,
  linalg, norms, lp, convex,
  computability, npc, spacetime, pcp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
