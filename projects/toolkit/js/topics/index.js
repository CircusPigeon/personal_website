// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=28c4db8f06be";
import independence from "./independence.js?v=28c4db8f06be";
import moments from "./moments.js?v=28c4db8f06be";
import averages from "./averages.js?v=28c4db8f06be";
import markov from "./markov.js?v=28c4db8f06be";
import chebyshev from "./chebyshev.js?v=28c4db8f06be";
import chernoff from "./chernoff.js?v=28c4db8f06be";
import bins from "./bins.js?v=28c4db8f06be";
import martingales from "./martingales.js?v=28c4db8f06be";
import distributions from "./distributions.js?v=28c4db8f06be";
import poisson from "./poisson.js?v=28c4db8f06be";
import highdim from "./highdim.js?v=28c4db8f06be";
import mle from "./mle.js?v=28c4db8f06be";
import bayes from "./bayes.js?v=28c4db8f06be";
import growth from "./growth.js?v=28c4db8f06be";
import sums from "./sums.js?v=28c4db8f06be";
import einequalities from "./einequalities.js?v=28c4db8f06be";
import ineq from "./ineq.js?v=28c4db8f06be";
import walks from "./walks.js?v=28c4db8f06be";
import spectral from "./spectral.js?v=28c4db8f06be";
import flows from "./flows.js?v=28c4db8f06be";
import expanders from "./expanders.js?v=28c4db8f06be";
import fourier from "./fourier.js?v=28c4db8f06be";
import dft from "./dft.js?v=28c4db8f06be";
import hyper from "./hyper.js?v=28c4db8f06be";
import smallbias from "./smallbias.js?v=28c4db8f06be";
import info from "./info.js?v=28c4db8f06be";
import tv from "./tv.js?v=28c4db8f06be";
import polys from "./polys.js?v=28c4db8f06be";
import codes from "./codes.js?v=28c4db8f06be";
import linalg from "./linalg.js?v=28c4db8f06be";
import mwu from "./mwu.js?v=28c4db8f06be";
import sketching from "./sketching.js?v=28c4db8f06be";
import norms from "./norms.js?v=28c4db8f06be";
import lp from "./lp.js?v=28c4db8f06be";
import convex from "./convex.js?v=28c4db8f06be";
import computability from "./computability.js?v=28c4db8f06be";
import npc from "./npc.js?v=28c4db8f06be";
import spacetime from "./spacetime.js?v=28c4db8f06be";
import pcp from "./pcp.js?v=28c4db8f06be";
import hilbert from "./hilbert.js?v=28c4db8f06be";
import qubits from "./qubits.js?v=28c4db8f06be";
import qstates from "./qstates.js?v=28c4db8f06be";
import channels from "./channels.js?v=28c4db8f06be";
import qalgorithms from "./qalgorithms.js?v=28c4db8f06be";
import query from "./query.js?v=28c4db8f06be";
import commcx from "./commcx.js?v=28c4db8f06be";
import finegrained from "./finegrained.js?v=28c4db8f06be";
import games from "./games.js?v=28c4db8f06be";
import stopping from "./stopping.js?v=28c4db8f06be";
import bandits from "./bandits.js?v=28c4db8f06be";
import structures from "./structures.js?v=28c4db8f06be";
import hashing from "./hashing.js?v=28c4db8f06be";
import compgeom from "./compgeom.js?v=28c4db8f06be";
import vcdim from "./vcdim.js?v=28c4db8f06be";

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
