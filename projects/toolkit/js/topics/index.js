// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=b72e1a2f49b1";
import independence from "./independence.js?v=b72e1a2f49b1";
import moments from "./moments.js?v=b72e1a2f49b1";
import averages from "./averages.js?v=b72e1a2f49b1";
import markov from "./markov.js?v=b72e1a2f49b1";
import chebyshev from "./chebyshev.js?v=b72e1a2f49b1";
import chernoff from "./chernoff.js?v=b72e1a2f49b1";
import bins from "./bins.js?v=b72e1a2f49b1";
import martingales from "./martingales.js?v=b72e1a2f49b1";
import distributions from "./distributions.js?v=b72e1a2f49b1";
import poisson from "./poisson.js?v=b72e1a2f49b1";
import highdim from "./highdim.js?v=b72e1a2f49b1";
import mle from "./mle.js?v=b72e1a2f49b1";
import bayes from "./bayes.js?v=b72e1a2f49b1";
import growth from "./growth.js?v=b72e1a2f49b1";
import sums from "./sums.js?v=b72e1a2f49b1";
import einequalities from "./einequalities.js?v=b72e1a2f49b1";
import ineq from "./ineq.js?v=b72e1a2f49b1";
import walks from "./walks.js?v=b72e1a2f49b1";
import spectral from "./spectral.js?v=b72e1a2f49b1";
import flows from "./flows.js?v=b72e1a2f49b1";
import expanders from "./expanders.js?v=b72e1a2f49b1";
import fourier from "./fourier.js?v=b72e1a2f49b1";
import dft from "./dft.js?v=b72e1a2f49b1";
import hyper from "./hyper.js?v=b72e1a2f49b1";
import smallbias from "./smallbias.js?v=b72e1a2f49b1";
import info from "./info.js?v=b72e1a2f49b1";
import tv from "./tv.js?v=b72e1a2f49b1";
import polys from "./polys.js?v=b72e1a2f49b1";
import codes from "./codes.js?v=b72e1a2f49b1";
import linalg from "./linalg.js?v=b72e1a2f49b1";
import mwu from "./mwu.js?v=b72e1a2f49b1";
import sketching from "./sketching.js?v=b72e1a2f49b1";
import norms from "./norms.js?v=b72e1a2f49b1";
import lp from "./lp.js?v=b72e1a2f49b1";
import convex from "./convex.js?v=b72e1a2f49b1";
import computability from "./computability.js?v=b72e1a2f49b1";
import npc from "./npc.js?v=b72e1a2f49b1";
import spacetime from "./spacetime.js?v=b72e1a2f49b1";
import pcp from "./pcp.js?v=b72e1a2f49b1";
import hilbert from "./hilbert.js?v=b72e1a2f49b1";
import qubits from "./qubits.js?v=b72e1a2f49b1";
import qstates from "./qstates.js?v=b72e1a2f49b1";
import channels from "./channels.js?v=b72e1a2f49b1";
import qalgorithms from "./qalgorithms.js?v=b72e1a2f49b1";
import query from "./query.js?v=b72e1a2f49b1";
import commcx from "./commcx.js?v=b72e1a2f49b1";
import finegrained from "./finegrained.js?v=b72e1a2f49b1";
import games from "./games.js?v=b72e1a2f49b1";
import stopping from "./stopping.js?v=b72e1a2f49b1";
import bandits from "./bandits.js?v=b72e1a2f49b1";
import structures from "./structures.js?v=b72e1a2f49b1";
import hashing from "./hashing.js?v=b72e1a2f49b1";
import compgeom from "./compgeom.js?v=b72e1a2f49b1";
import vcdim from "./vcdim.js?v=b72e1a2f49b1";
import epsnets from "./epsnets.js?v=b72e1a2f49b1";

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
  compgeom, highdim, vcdim, epsnets,
  linalg, norms, lp, convex,
  computability, npc, spacetime, pcp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
