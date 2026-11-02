// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=b064fa0ac4af";
import independence from "./independence.js?v=b064fa0ac4af";
import moments from "./moments.js?v=b064fa0ac4af";
import averages from "./averages.js?v=b064fa0ac4af";
import markov from "./markov.js?v=b064fa0ac4af";
import chebyshev from "./chebyshev.js?v=b064fa0ac4af";
import chernoff from "./chernoff.js?v=b064fa0ac4af";
import bins from "./bins.js?v=b064fa0ac4af";
import martingales from "./martingales.js?v=b064fa0ac4af";
import distributions from "./distributions.js?v=b064fa0ac4af";
import poisson from "./poisson.js?v=b064fa0ac4af";
import highdim from "./highdim.js?v=b064fa0ac4af";
import mle from "./mle.js?v=b064fa0ac4af";
import bayes from "./bayes.js?v=b064fa0ac4af";
import growth from "./growth.js?v=b064fa0ac4af";
import sums from "./sums.js?v=b064fa0ac4af";
import einequalities from "./einequalities.js?v=b064fa0ac4af";
import ineq from "./ineq.js?v=b064fa0ac4af";
import walks from "./walks.js?v=b064fa0ac4af";
import couplings from "./couplings.js?v=b064fa0ac4af";
import spectral from "./spectral.js?v=b064fa0ac4af";
import flows from "./flows.js?v=b064fa0ac4af";
import expanders from "./expanders.js?v=b064fa0ac4af";
import fourier from "./fourier.js?v=b064fa0ac4af";
import dft from "./dft.js?v=b064fa0ac4af";
import hyper from "./hyper.js?v=b064fa0ac4af";
import smallbias from "./smallbias.js?v=b064fa0ac4af";
import info from "./info.js?v=b064fa0ac4af";
import tv from "./tv.js?v=b064fa0ac4af";
import polys from "./polys.js?v=b064fa0ac4af";
import codes from "./codes.js?v=b064fa0ac4af";
import linalg from "./linalg.js?v=b064fa0ac4af";
import mwu from "./mwu.js?v=b064fa0ac4af";
import sketching from "./sketching.js?v=b064fa0ac4af";
import norms from "./norms.js?v=b064fa0ac4af";
import lp from "./lp.js?v=b064fa0ac4af";
import convex from "./convex.js?v=b064fa0ac4af";
import computability from "./computability.js?v=b064fa0ac4af";
import npc from "./npc.js?v=b064fa0ac4af";
import spacetime from "./spacetime.js?v=b064fa0ac4af";
import pcp from "./pcp.js?v=b064fa0ac4af";
import hilbert from "./hilbert.js?v=b064fa0ac4af";
import qubits from "./qubits.js?v=b064fa0ac4af";
import qstates from "./qstates.js?v=b064fa0ac4af";
import channels from "./channels.js?v=b064fa0ac4af";
import qalgorithms from "./qalgorithms.js?v=b064fa0ac4af";
import query from "./query.js?v=b064fa0ac4af";
import commcx from "./commcx.js?v=b064fa0ac4af";
import finegrained from "./finegrained.js?v=b064fa0ac4af";
import games from "./games.js?v=b064fa0ac4af";
import stopping from "./stopping.js?v=b064fa0ac4af";
import bandits from "./bandits.js?v=b064fa0ac4af";
import structures from "./structures.js?v=b064fa0ac4af";
import hashing from "./hashing.js?v=b064fa0ac4af";
import compgeom from "./compgeom.js?v=b064fa0ac4af";
import vcdim from "./vcdim.js?v=b064fa0ac4af";
import epsnets from "./epsnets.js?v=b064fa0ac4af";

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
  walks, couplings, spectral, flows, expanders,
  fourier, dft, hyper, smallbias,
  info, tv,
  polys, codes,
  mwu, bandits, stopping, games,
  structures, hashing, sketching,
  compgeom, highdim, vcdim, epsnets,
  linalg, norms, lp, convex,
  computability, npc, spacetime, pcp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
