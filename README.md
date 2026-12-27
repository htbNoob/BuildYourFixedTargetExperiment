# Beamtime

A 3D game about running a fixed-target particle physics experiment.

**[Play it in the browser](https://htbnoob.github.io/BuildYourFixedTargetExperiment/)**

![A six-sector spectrometer in the target hall](docs/screenshot.jpg)

You are the lead scientist. Buy detectors and magnets, place them freely around the target, cable them to the readout and apply for beamtime. Watch the raw data come in, find what went wrong, then fit the spectra, identify the particles and publish. Good papers bring money, points and better beams. New to particle physics? The title page has a two-minute introduction.

- Photon, proton, π⁻, K⁻, silver, gold and lead beams
- Flat walls, barrels, sector detectors and balls of crystals
- Raw data plots for every detector, with noisy channels, shifted times, drifting gains and tripped chambers to find and correct
- A referee who looks at the fit and not only at the number
- Papers with a figure for every quantity, and world averages with scale factors like those of the Particle Data Group
- 38 particles and nuclei to find, hypernuclei among them, and the temperature, flow and fluctuations of hot nuclear matter
- Five grand goals that win the game

## How real is the physics?

| Part | How it is done |
| --- | --- |
| Decays | Exact two- and three-body kinematics, real masses, widths, lifetimes and branching fractions |
| Tracks | Stepped through the magnetic field, multiple scattering after Highland, momentum resolution from a Kalman filter |
| Energy loss | Bethe–Bloch shape with density effect, normalised per material. No Landau tails in the simulation, no secondary particles |
| Photons and showers | Conversion and interaction from radiation and interaction lengths. Calorimeter resolution is a formula per material, not a shower simulation |
| Particle identification | Time of flight, dE/dx, Cherenkov threshold and rings from the usual formulas |
| Production | Parameterised: thresholds from conserved quantum numbers, cross sections and yields that follow measured trends. Energy, momentum, charge and baryon number are conserved in every hadronic event |
| Faults of the detectors | Invented, but of the kind that real beamtimes have |

Three goals are open questions in real physics. Their values vary a little between campaigns, inside what is known:

- **Scalar glueball candidate f₀(1710):** mass and width around the values of the [Particle Data Group](https://pdg.lbl.gov/2026/listings/rpp2026-list-f0-1710.pdf). Its production rate is an assumption.
- **Dark photon:** may or may not exist in a campaign. If it does, its coupling lies near the limits of earlier searches, and its rate follows from the η.
- **Critical endpoint:** at 530 to 580 MeV baryon chemical potential, between the region that [lattice QCD](https://arxiv.org/abs/2502.10267) disfavours and the energies where [STAR](https://arxiv.org/abs/2612.12520) sees ordinary behaviour. The size of its signal is an assumption.

The campaign is kept in your browser. The menu can also save it to a file and load it again.

## Changing the game

The page plays `index.html`, one file that contains everything. It is generated, so change the files in `source/` and build it again. This needs [Node.js](https://nodejs.org).

```
npm install
npm run dev      # try your changes at http://localhost:8000
npm run build    # write index.html
```

| Folder | Content |
| --- | --- |
| `source/js/phys` | Particles, beams, event generators, detector response, spectra and fits |
| `source/js/hall` | 3D hall, detector models, event display |
| `source/js/ui` | Panels: shop, proposal, run, raw data, analysis, papers, goals |
| `source/js/game.js` | Rules: money, points, committee, saved games |
| `source/js/quests.js` | The five grand goals |
| `source/js/texts.js` | Plain-language texts and the introduction |

## License

MIT, see [LICENSE](LICENSE). The game includes [three.js](https://threejs.org) (MIT) and the [Barlow](https://github.com/jpt/barlow) typeface (SIL Open Font License); their licenses are in [`licenses`](licenses).
