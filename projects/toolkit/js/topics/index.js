// Every topic, grouped into areas. A topic module exports
// { id, name, short, area, blurb, seeAlso, learn: { intro, facts, sections, playground, thumbs, uses }, problems }.

import linearity from "./linearity.js?v=86184b1e253d";
import independence from "./independence.js?v=86184b1e253d";
import moments from "./moments.js?v=86184b1e253d";
import averages from "./averages.js?v=86184b1e253d";
import markov from "./markov.js?v=86184b1e253d";
import chebyshev from "./chebyshev.js?v=86184b1e253d";
import chernoff from "./chernoff.js?v=86184b1e253d";
import bins from "./bins.js?v=86184b1e253d";
import martingales from "./martingales.js?v=86184b1e253d";
import distributions from "./distributions.js?v=86184b1e253d";
import poisson from "./poisson.js?v=86184b1e253d";
import highdim from "./highdim.js?v=86184b1e253d";
import mle from "./mle.js?v=86184b1e253d";
import bayes from "./bayes.js?v=86184b1e253d";
import growth from "./growth.js?v=86184b1e253d";
import sums from "./sums.js?v=86184b1e253d";
import einequalities from "./einequalities.js?v=86184b1e253d";
import ineq from "./ineq.js?v=86184b1e253d";
import walks from "./walks.js?v=86184b1e253d";
import couplings from "./couplings.js?v=86184b1e253d";
import spectral from "./spectral.js?v=86184b1e253d";
import flows from "./flows.js?v=86184b1e253d";
import expanders from "./expanders.js?v=86184b1e253d";
import fourier from "./fourier.js?v=86184b1e253d";
import dft from "./dft.js?v=86184b1e253d";
import hyper from "./hyper.js?v=86184b1e253d";
import smallbias from "./smallbias.js?v=86184b1e253d";
import info from "./info.js?v=86184b1e253d";
import tv from "./tv.js?v=86184b1e253d";
import polys from "./polys.js?v=86184b1e253d";
import codes from "./codes.js?v=86184b1e253d";
import linearcodes from "./linearcodes.js?v=86184b1e253d";
import linalg from "./linalg.js?v=86184b1e253d";
import mwu from "./mwu.js?v=86184b1e253d";
import sketching from "./sketching.js?v=86184b1e253d";
import norms from "./norms.js?v=86184b1e253d";
import lp from "./lp.js?v=86184b1e253d";
import convex from "./convex.js?v=86184b1e253d";
import computability from "./computability.js?v=86184b1e253d";
import npc from "./npc.js?v=86184b1e253d";
import spacetime from "./spacetime.js?v=86184b1e253d";
import pcp from "./pcp.js?v=86184b1e253d";
import hilbert from "./hilbert.js?v=86184b1e253d";
import qubits from "./qubits.js?v=86184b1e253d";
import qstates from "./qstates.js?v=86184b1e253d";
import channels from "./channels.js?v=86184b1e253d";
import qalgorithms from "./qalgorithms.js?v=86184b1e253d";
import query from "./query.js?v=86184b1e253d";
import commcx from "./commcx.js?v=86184b1e253d";
import finegrained from "./finegrained.js?v=86184b1e253d";
import games from "./games.js?v=86184b1e253d";
import stopping from "./stopping.js?v=86184b1e253d";
import bandits from "./bandits.js?v=86184b1e253d";
import heaps from "./heaps.js?v=86184b1e253d";
import searchtrees from "./searchtrees.js?v=86184b1e253d";
import rangequeries from "./rangequeries.js?v=86184b1e253d";
import strings from "./strings.js?v=86184b1e253d";
import structures from "./structures.js?v=86184b1e253d";
import hashing from "./hashing.js?v=86184b1e253d";
import compgeom from "./compgeom.js?v=86184b1e253d";
import vcdim from "./vcdim.js?v=86184b1e253d";
import epsnets from "./epsnets.js?v=86184b1e253d";
import pac from "./pac.js?v=86184b1e253d";
import mechanisms from "./mechanisms.js?v=86184b1e253d";
import fairdiv from "./fairdiv.js?v=86184b1e253d";
import randomness from "./randomness.js?v=86184b1e253d";
import counting from "./counting.js?v=86184b1e253d";
import tfnp from "./tfnp.js?v=86184b1e253d";

export const AREAS = [
  { id: "asym", name: "Asymptotics & sums" },
  { id: "opt", name: "Linear algebra & optimization" },
  { id: "prob", name: "Probability basics" },
  { id: "dist", name: "Distributions & limits" },
  { id: "conc", name: "Concentration" },
  { id: "stat", name: "Estimation & inference" },
  { id: "info", name: "Information & distances" },
  { id: "four", name: "Fourier analysis" },
  { id: "algebra", name: "Algebra & codes" },
  { id: "graph", name: "Graphs & spectra" },
  { id: "geom", name: "Geometry" },
  { id: "ds", name: "Data structures" },
  { id: "alg", name: "Algorithms & learning" },
  { id: "game", name: "Game theory" },
  { id: "cplx", name: "Complexity & computability" },
  { id: "beyond", name: "Beyond P and NP" },
  { id: "lower", name: "Lower bounds" },
  { id: "quantum", name: "Quantum computing" },
];

export const TOPICS = [
  growth, sums, einequalities, ineq,
  linalg, norms, lp, convex,
  linearity, independence, moments, averages, bins,
  distributions, poisson,
  markov, chebyshev, chernoff, martingales,
  mle, bayes,
  info, tv,
  fourier, dft, hyper, smallbias,
  polys, codes, linearcodes,
  walks, couplings, spectral, flows, expanders,
  compgeom, highdim, vcdim, epsnets,
  heaps, searchtrees, structures, rangequeries, strings, hashing, sketching,
  mwu, bandits, stopping, pac,
  games, mechanisms, fairdiv,
  computability, npc, spacetime, pcp,
  randomness, counting, tfnp,
  query, commcx, finegrained,
  hilbert, qubits, qstates, channels, qalgorithms,
];

export const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const areaOf = (t) => AREAS.find((a) => a.id === t.area);
