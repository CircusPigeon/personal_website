// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=61fb7d8f4a29";
import independence from "./independence.js?v=61fb7d8f4a29";
import moments from "./moments.js?v=61fb7d8f4a29";
import averages from "./averages.js?v=61fb7d8f4a29";
import markov from "./markov.js?v=61fb7d8f4a29";
import chebyshev from "./chebyshev.js?v=61fb7d8f4a29";
import chernoff from "./chernoff.js?v=61fb7d8f4a29";
import bins from "./bins.js?v=61fb7d8f4a29";
import martingales from "./martingales.js?v=61fb7d8f4a29";
import distributions from "./distributions.js?v=61fb7d8f4a29";
import poisson from "./poisson.js?v=61fb7d8f4a29";
import highdim from "./highdim.js?v=61fb7d8f4a29";
import mle from "./mle.js?v=61fb7d8f4a29";
import bayes from "./bayes.js?v=61fb7d8f4a29";
import growth from "./growth.js?v=61fb7d8f4a29";
import sums from "./sums.js?v=61fb7d8f4a29";
import einequalities from "./einequalities.js?v=61fb7d8f4a29";
import ineq from "./ineq.js?v=61fb7d8f4a29";
import walks from "./walks.js?v=61fb7d8f4a29";
import spectral from "./spectral.js?v=61fb7d8f4a29";
import flows from "./flows.js?v=61fb7d8f4a29";
import expanders from "./expanders.js?v=61fb7d8f4a29";
import fourier from "./fourier.js?v=61fb7d8f4a29";
import dft from "./dft.js?v=61fb7d8f4a29";
import hyper from "./hyper.js?v=61fb7d8f4a29";
import smallbias from "./smallbias.js?v=61fb7d8f4a29";
import info from "./info.js?v=61fb7d8f4a29";
import tv from "./tv.js?v=61fb7d8f4a29";
import polys from "./polys.js?v=61fb7d8f4a29";
import codes from "./codes.js?v=61fb7d8f4a29";
import linalg from "./linalg.js?v=61fb7d8f4a29";
import mwu from "./mwu.js?v=61fb7d8f4a29";
import sketching from "./sketching.js?v=61fb7d8f4a29";
import norms from "./norms.js?v=61fb7d8f4a29";
import lp from "./lp.js?v=61fb7d8f4a29";
import convex from "./convex.js?v=61fb7d8f4a29";
import computability from "./computability.js?v=61fb7d8f4a29";
import npc from "./npc.js?v=61fb7d8f4a29";
import spacetime from "./spacetime.js?v=61fb7d8f4a29";
import pcp from "./pcp.js?v=61fb7d8f4a29";
import hilbert from "./hilbert.js?v=61fb7d8f4a29";
import qubits from "./qubits.js?v=61fb7d8f4a29";
import qstates from "./qstates.js?v=61fb7d8f4a29";
import channels from "./channels.js?v=61fb7d8f4a29";
import qalgorithms from "./qalgorithms.js?v=61fb7d8f4a29";
import query from "./query.js?v=61fb7d8f4a29";
import commcx from "./commcx.js?v=61fb7d8f4a29";
import finegrained from "./finegrained.js?v=61fb7d8f4a29";
import games from "./games.js?v=61fb7d8f4a29";
import stopping from "./stopping.js?v=61fb7d8f4a29";
import bandits from "./bandits.js?v=61fb7d8f4a29";
import structures from "./structures.js?v=61fb7d8f4a29";
import hashing from "./hashing.js?v=61fb7d8f4a29";
import compgeom from "./compgeom.js?v=61fb7d8f4a29";
import vcdim from "./vcdim.js?v=61fb7d8f4a29";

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
