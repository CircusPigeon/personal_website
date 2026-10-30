// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=d6b4539e646e";
import independence from "./independence.js?v=d6b4539e646e";
import moments from "./moments.js?v=d6b4539e646e";
import averages from "./averages.js?v=d6b4539e646e";
import markov from "./markov.js?v=d6b4539e646e";
import chebyshev from "./chebyshev.js?v=d6b4539e646e";
import chernoff from "./chernoff.js?v=d6b4539e646e";
import bins from "./bins.js?v=d6b4539e646e";
import martingales from "./martingales.js?v=d6b4539e646e";
import distributions from "./distributions.js?v=d6b4539e646e";
import poisson from "./poisson.js?v=d6b4539e646e";
import highdim from "./highdim.js?v=d6b4539e646e";
import mle from "./mle.js?v=d6b4539e646e";
import bayes from "./bayes.js?v=d6b4539e646e";
import growth from "./growth.js?v=d6b4539e646e";
import sums from "./sums.js?v=d6b4539e646e";
import einequalities from "./einequalities.js?v=d6b4539e646e";
import ineq from "./ineq.js?v=d6b4539e646e";
import walks from "./walks.js?v=d6b4539e646e";
import spectral from "./spectral.js?v=d6b4539e646e";
import flows from "./flows.js?v=d6b4539e646e";
import expanders from "./expanders.js?v=d6b4539e646e";
import fourier from "./fourier.js?v=d6b4539e646e";
import dft from "./dft.js?v=d6b4539e646e";
import hyper from "./hyper.js?v=d6b4539e646e";
import smallbias from "./smallbias.js?v=d6b4539e646e";
import info from "./info.js?v=d6b4539e646e";
import tv from "./tv.js?v=d6b4539e646e";
import polys from "./polys.js?v=d6b4539e646e";
import codes from "./codes.js?v=d6b4539e646e";
import linalg from "./linalg.js?v=d6b4539e646e";
import mwu from "./mwu.js?v=d6b4539e646e";
import sketching from "./sketching.js?v=d6b4539e646e";
import norms from "./norms.js?v=d6b4539e646e";
import lp from "./lp.js?v=d6b4539e646e";
import convex from "./convex.js?v=d6b4539e646e";
import computability from "./computability.js?v=d6b4539e646e";
import npc from "./npc.js?v=d6b4539e646e";
import spacetime from "./spacetime.js?v=d6b4539e646e";
import pcp from "./pcp.js?v=d6b4539e646e";
import hilbert from "./hilbert.js?v=d6b4539e646e";
import qubits from "./qubits.js?v=d6b4539e646e";
import qstates from "./qstates.js?v=d6b4539e646e";
import channels from "./channels.js?v=d6b4539e646e";
import qalgorithms from "./qalgorithms.js?v=d6b4539e646e";
import query from "./query.js?v=d6b4539e646e";
import commcx from "./commcx.js?v=d6b4539e646e";
import finegrained from "./finegrained.js?v=d6b4539e646e";
import games from "./games.js?v=d6b4539e646e";
import stopping from "./stopping.js?v=d6b4539e646e";
import bandits from "./bandits.js?v=d6b4539e646e";
import structures from "./structures.js?v=d6b4539e646e";
import hashing from "./hashing.js?v=d6b4539e646e";
import compgeom from "./compgeom.js?v=d6b4539e646e";
import vcdim from "./vcdim.js?v=d6b4539e646e";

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
