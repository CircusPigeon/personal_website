// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=69f47122a36d";
import independence from "./independence.js?v=69f47122a36d";
import moments from "./moments.js?v=69f47122a36d";
import averages from "./averages.js?v=69f47122a36d";
import markov from "./markov.js?v=69f47122a36d";
import chebyshev from "./chebyshev.js?v=69f47122a36d";
import chernoff from "./chernoff.js?v=69f47122a36d";
import bins from "./bins.js?v=69f47122a36d";
import martingales from "./martingales.js?v=69f47122a36d";
import distributions from "./distributions.js?v=69f47122a36d";
import poisson from "./poisson.js?v=69f47122a36d";
import highdim from "./highdim.js?v=69f47122a36d";
import mle from "./mle.js?v=69f47122a36d";
import bayes from "./bayes.js?v=69f47122a36d";
import growth from "./growth.js?v=69f47122a36d";
import sums from "./sums.js?v=69f47122a36d";
import einequalities from "./einequalities.js?v=69f47122a36d";
import ineq from "./ineq.js?v=69f47122a36d";
import walks from "./walks.js?v=69f47122a36d";
import spectral from "./spectral.js?v=69f47122a36d";
import flows from "./flows.js?v=69f47122a36d";
import expanders from "./expanders.js?v=69f47122a36d";
import fourier from "./fourier.js?v=69f47122a36d";
import dft from "./dft.js?v=69f47122a36d";
import hyper from "./hyper.js?v=69f47122a36d";
import smallbias from "./smallbias.js?v=69f47122a36d";
import info from "./info.js?v=69f47122a36d";
import tv from "./tv.js?v=69f47122a36d";
import polys from "./polys.js?v=69f47122a36d";
import codes from "./codes.js?v=69f47122a36d";
import linalg from "./linalg.js?v=69f47122a36d";
import mwu from "./mwu.js?v=69f47122a36d";
import sketching from "./sketching.js?v=69f47122a36d";
import norms from "./norms.js?v=69f47122a36d";
import lp from "./lp.js?v=69f47122a36d";
import convex from "./convex.js?v=69f47122a36d";
import computability from "./computability.js?v=69f47122a36d";
import npc from "./npc.js?v=69f47122a36d";
import spacetime from "./spacetime.js?v=69f47122a36d";
import pcp from "./pcp.js?v=69f47122a36d";
import hilbert from "./hilbert.js?v=69f47122a36d";
import qubits from "./qubits.js?v=69f47122a36d";
import qstates from "./qstates.js?v=69f47122a36d";
import channels from "./channels.js?v=69f47122a36d";
import qalgorithms from "./qalgorithms.js?v=69f47122a36d";
import query from "./query.js?v=69f47122a36d";
import commcx from "./commcx.js?v=69f47122a36d";
import finegrained from "./finegrained.js?v=69f47122a36d";
import games from "./games.js?v=69f47122a36d";
import stopping from "./stopping.js?v=69f47122a36d";
import bandits from "./bandits.js?v=69f47122a36d";
import structures from "./structures.js?v=69f47122a36d";
import hashing from "./hashing.js?v=69f47122a36d";
import compgeom from "./compgeom.js?v=69f47122a36d";
import vcdim from "./vcdim.js?v=69f47122a36d";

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
  distributions, poisson,
  mle, bayes,
  growth, sums, einequalities, ineq,
  walks, spectral, flows, expanders,
  fourier, dft, hyper, smallbias,
  info, tv,
  polys, codes,
  mwu, bandits, stopping, games,
  structures, hashing, sketching,
  compgeom, highdim, vcdim,
  linalg, norms, lp, convex,
  computability, npc, spacetime, pcp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
