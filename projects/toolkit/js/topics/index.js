// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=ece9f5fb9a59";
import independence from "./independence.js?v=ece9f5fb9a59";
import moments from "./moments.js?v=ece9f5fb9a59";
import averages from "./averages.js?v=ece9f5fb9a59";
import markov from "./markov.js?v=ece9f5fb9a59";
import chebyshev from "./chebyshev.js?v=ece9f5fb9a59";
import chernoff from "./chernoff.js?v=ece9f5fb9a59";
import bins from "./bins.js?v=ece9f5fb9a59";
import martingales from "./martingales.js?v=ece9f5fb9a59";
import distributions from "./distributions.js?v=ece9f5fb9a59";
import poisson from "./poisson.js?v=ece9f5fb9a59";
import highdim from "./highdim.js?v=ece9f5fb9a59";
import mle from "./mle.js?v=ece9f5fb9a59";
import bayes from "./bayes.js?v=ece9f5fb9a59";
import growth from "./growth.js?v=ece9f5fb9a59";
import sums from "./sums.js?v=ece9f5fb9a59";
import einequalities from "./einequalities.js?v=ece9f5fb9a59";
import ineq from "./ineq.js?v=ece9f5fb9a59";
import walks from "./walks.js?v=ece9f5fb9a59";
import spectral from "./spectral.js?v=ece9f5fb9a59";
import flows from "./flows.js?v=ece9f5fb9a59";
import expanders from "./expanders.js?v=ece9f5fb9a59";
import fourier from "./fourier.js?v=ece9f5fb9a59";
import dft from "./dft.js?v=ece9f5fb9a59";
import hyper from "./hyper.js?v=ece9f5fb9a59";
import smallbias from "./smallbias.js?v=ece9f5fb9a59";
import info from "./info.js?v=ece9f5fb9a59";
import tv from "./tv.js?v=ece9f5fb9a59";
import polys from "./polys.js?v=ece9f5fb9a59";
import codes from "./codes.js?v=ece9f5fb9a59";
import linalg from "./linalg.js?v=ece9f5fb9a59";
import mwu from "./mwu.js?v=ece9f5fb9a59";
import sketching from "./sketching.js?v=ece9f5fb9a59";
import norms from "./norms.js?v=ece9f5fb9a59";
import lp from "./lp.js?v=ece9f5fb9a59";
import convex from "./convex.js?v=ece9f5fb9a59";
import computability from "./computability.js?v=ece9f5fb9a59";
import npc from "./npc.js?v=ece9f5fb9a59";
import spacetime from "./spacetime.js?v=ece9f5fb9a59";
import pcp from "./pcp.js?v=ece9f5fb9a59";
import hilbert from "./hilbert.js?v=ece9f5fb9a59";
import qubits from "./qubits.js?v=ece9f5fb9a59";
import qstates from "./qstates.js?v=ece9f5fb9a59";
import channels from "./channels.js?v=ece9f5fb9a59";
import qalgorithms from "./qalgorithms.js?v=ece9f5fb9a59";
import query from "./query.js?v=ece9f5fb9a59";
import commcx from "./commcx.js?v=ece9f5fb9a59";
import finegrained from "./finegrained.js?v=ece9f5fb9a59";
import games from "./games.js?v=ece9f5fb9a59";
import stopping from "./stopping.js?v=ece9f5fb9a59";
import bandits from "./bandits.js?v=ece9f5fb9a59";
import structures from "./structures.js?v=ece9f5fb9a59";
import hashing from "./hashing.js?v=ece9f5fb9a59";
import compgeom from "./compgeom.js?v=ece9f5fb9a59";
import vcdim from "./vcdim.js?v=ece9f5fb9a59";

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
