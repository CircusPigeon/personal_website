// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=7dcd7f56ba16";
import independence from "./independence.js?v=7dcd7f56ba16";
import moments from "./moments.js?v=7dcd7f56ba16";
import averages from "./averages.js?v=7dcd7f56ba16";
import markov from "./markov.js?v=7dcd7f56ba16";
import chebyshev from "./chebyshev.js?v=7dcd7f56ba16";
import chernoff from "./chernoff.js?v=7dcd7f56ba16";
import bins from "./bins.js?v=7dcd7f56ba16";
import martingales from "./martingales.js?v=7dcd7f56ba16";
import distributions from "./distributions.js?v=7dcd7f56ba16";
import poisson from "./poisson.js?v=7dcd7f56ba16";
import highdim from "./highdim.js?v=7dcd7f56ba16";
import mle from "./mle.js?v=7dcd7f56ba16";
import bayes from "./bayes.js?v=7dcd7f56ba16";
import growth from "./growth.js?v=7dcd7f56ba16";
import sums from "./sums.js?v=7dcd7f56ba16";
import einequalities from "./einequalities.js?v=7dcd7f56ba16";
import ineq from "./ineq.js?v=7dcd7f56ba16";
import walks from "./walks.js?v=7dcd7f56ba16";
import spectral from "./spectral.js?v=7dcd7f56ba16";
import flows from "./flows.js?v=7dcd7f56ba16";
import expanders from "./expanders.js?v=7dcd7f56ba16";
import fourier from "./fourier.js?v=7dcd7f56ba16";
import dft from "./dft.js?v=7dcd7f56ba16";
import hyper from "./hyper.js?v=7dcd7f56ba16";
import smallbias from "./smallbias.js?v=7dcd7f56ba16";
import info from "./info.js?v=7dcd7f56ba16";
import tv from "./tv.js?v=7dcd7f56ba16";
import polys from "./polys.js?v=7dcd7f56ba16";
import codes from "./codes.js?v=7dcd7f56ba16";
import linalg from "./linalg.js?v=7dcd7f56ba16";
import mwu from "./mwu.js?v=7dcd7f56ba16";
import sketching from "./sketching.js?v=7dcd7f56ba16";
import norms from "./norms.js?v=7dcd7f56ba16";
import lp from "./lp.js?v=7dcd7f56ba16";
import convex from "./convex.js?v=7dcd7f56ba16";
import computability from "./computability.js?v=7dcd7f56ba16";
import npc from "./npc.js?v=7dcd7f56ba16";
import spacetime from "./spacetime.js?v=7dcd7f56ba16";
import pcp from "./pcp.js?v=7dcd7f56ba16";
import hilbert from "./hilbert.js?v=7dcd7f56ba16";
import qubits from "./qubits.js?v=7dcd7f56ba16";
import qstates from "./qstates.js?v=7dcd7f56ba16";
import channels from "./channels.js?v=7dcd7f56ba16";
import qalgorithms from "./qalgorithms.js?v=7dcd7f56ba16";
import query from "./query.js?v=7dcd7f56ba16";
import commcx from "./commcx.js?v=7dcd7f56ba16";
import finegrained from "./finegrained.js?v=7dcd7f56ba16";
import games from "./games.js?v=7dcd7f56ba16";
import stopping from "./stopping.js?v=7dcd7f56ba16";
import bandits from "./bandits.js?v=7dcd7f56ba16";
import structures from "./structures.js?v=7dcd7f56ba16";
import hashing from "./hashing.js?v=7dcd7f56ba16";
import compgeom from "./compgeom.js?v=7dcd7f56ba16";
import vcdim from "./vcdim.js?v=7dcd7f56ba16";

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
