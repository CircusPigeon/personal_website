// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=3e6dbe0901f7";
import independence from "./independence.js?v=3e6dbe0901f7";
import moments from "./moments.js?v=3e6dbe0901f7";
import averages from "./averages.js?v=3e6dbe0901f7";
import markov from "./markov.js?v=3e6dbe0901f7";
import chebyshev from "./chebyshev.js?v=3e6dbe0901f7";
import chernoff from "./chernoff.js?v=3e6dbe0901f7";
import bins from "./bins.js?v=3e6dbe0901f7";
import martingales from "./martingales.js?v=3e6dbe0901f7";
import distributions from "./distributions.js?v=3e6dbe0901f7";
import poisson from "./poisson.js?v=3e6dbe0901f7";
import highdim from "./highdim.js?v=3e6dbe0901f7";
import mle from "./mle.js?v=3e6dbe0901f7";
import bayes from "./bayes.js?v=3e6dbe0901f7";
import growth from "./growth.js?v=3e6dbe0901f7";
import sums from "./sums.js?v=3e6dbe0901f7";
import einequalities from "./einequalities.js?v=3e6dbe0901f7";
import ineq from "./ineq.js?v=3e6dbe0901f7";
import walks from "./walks.js?v=3e6dbe0901f7";
import spectral from "./spectral.js?v=3e6dbe0901f7";
import flows from "./flows.js?v=3e6dbe0901f7";
import expanders from "./expanders.js?v=3e6dbe0901f7";
import fourier from "./fourier.js?v=3e6dbe0901f7";
import dft from "./dft.js?v=3e6dbe0901f7";
import hyper from "./hyper.js?v=3e6dbe0901f7";
import smallbias from "./smallbias.js?v=3e6dbe0901f7";
import info from "./info.js?v=3e6dbe0901f7";
import tv from "./tv.js?v=3e6dbe0901f7";
import polys from "./polys.js?v=3e6dbe0901f7";
import codes from "./codes.js?v=3e6dbe0901f7";
import linalg from "./linalg.js?v=3e6dbe0901f7";
import mwu from "./mwu.js?v=3e6dbe0901f7";
import sketching from "./sketching.js?v=3e6dbe0901f7";
import norms from "./norms.js?v=3e6dbe0901f7";
import lp from "./lp.js?v=3e6dbe0901f7";
import convex from "./convex.js?v=3e6dbe0901f7";
import computability from "./computability.js?v=3e6dbe0901f7";
import npc from "./npc.js?v=3e6dbe0901f7";
import spacetime from "./spacetime.js?v=3e6dbe0901f7";
import pcp from "./pcp.js?v=3e6dbe0901f7";
import hilbert from "./hilbert.js?v=3e6dbe0901f7";
import qubits from "./qubits.js?v=3e6dbe0901f7";
import qstates from "./qstates.js?v=3e6dbe0901f7";
import channels from "./channels.js?v=3e6dbe0901f7";
import qalgorithms from "./qalgorithms.js?v=3e6dbe0901f7";
import query from "./query.js?v=3e6dbe0901f7";
import commcx from "./commcx.js?v=3e6dbe0901f7";
import finegrained from "./finegrained.js?v=3e6dbe0901f7";
import games from "./games.js?v=3e6dbe0901f7";
import stopping from "./stopping.js?v=3e6dbe0901f7";
import bandits from "./bandits.js?v=3e6dbe0901f7";
import structures from "./structures.js?v=3e6dbe0901f7";
import hashing from "./hashing.js?v=3e6dbe0901f7";
import compgeom from "./compgeom.js?v=3e6dbe0901f7";
import vcdim from "./vcdim.js?v=3e6dbe0901f7";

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
