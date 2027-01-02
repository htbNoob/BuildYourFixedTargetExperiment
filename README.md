# Beamtime

A 3D game about particle physics with two careers: lead a fixed-target experiment, or run the accelerator that feeds it.

**[Play it in the browser](https://htbnoob.github.io/BuildYourFixedTargetExperiment/)**

![A six-sector spectrometer in the target hall](docs/screenshot.jpg)

**Lead an experiment.** Buy detectors and magnets, place them freely around the target, cable them to the readout and apply for beamtime. Watch the raw data come in, find what went wrong, then fit the spectra, identify the particles and publish. Good papers bring money, points and better beams. New to particle physics? The title page has a two-minute introduction.

- Photon, proton, π⁻, K⁻, silver, gold and lead beams, and radioactive boron-8 and carbon-15
- Flat walls, barrels, sector detectors and balls of crystals
- Flight paths behind your own magnets, and detector arms for neutrons, fragments and protons
- Raw data plots for every detector, with noisy channels, shifted times, drifting gains and tripped chambers to find and correct
- Cross sections as they are really measured: the signal is fitted in bins of angle and momentum, or of rapidity and transverse momentum for ion beams, and every bin gets its own acceptance. You choose the region and the binning
- A referee who looks at the fits and not only at the number
- Papers with a figure for every quantity, and world averages with scale factors like those of the Particle Data Group
- 38 particles and nuclei to find, hypernuclei among them, and the temperature, flow and fluctuations of hot nuclear matter
- Reactions of the stars, run backwards: a fast nucleus breaks up in the electric field of lead
- Six grand goals that win the game

**Run the accelerator.** An ion source, a linear accelerator and two rings serve up to seven halls, with secondary beams of pions, kaons and rare isotopes. Share the magnet cycles among experiments that need different ions at different energies, tune the machine section by section, plan the shutdowns against the calendar, and deal with leaks, short circuits, failing pumps and, if it goes badly, a fire. The experiments and the directorate both judge you.

- Tune diagram with resonances and space charge, longitudinal phase space, beam spots, spill structure, supercycle
- Hidden faults that show in the readings before they break something
- Crews, spare parts, radiation cooldown, night shifts, upgrades and an annual review
- Five goals, and a save of its own

## How real is the physics?

| Part | How it is done |
| --- | --- |
| Decays | Exact two- and three-body kinematics, real masses, widths, lifetimes and branching fractions |
| Tracks | Stepped through the magnetic field, multiple scattering after Highland, momentum resolution from a Kalman filter |
| Energy loss | Bethe–Bloch shape with density effect, normalised per material. No Landau tails in the simulation, no secondary particles |
| Photons and showers | Conversion and interaction from radiation and interaction lengths. Calorimeter resolution is a formula per material, not a shower simulation |
| Particle identification | Time of flight, dE/dx, Cherenkov threshold and rings from the usual formulas |
| Production | Parameterised: thresholds from conserved quantum numbers, cross sections and yields that follow measured trends. Energy, momentum, charge and baryon number are conserved in every hadronic event |
| Cross sections | In every campaign the true momentum spectra differ a little from the simulated ones, so one average efficiency gives a wrong number and the sum of corrected bins the right one. Bins that are too fine lose the signal or mix through the resolution, bins that are too coarse depend on the simulated spectrum. The unmeasured part is extrapolated, with an uncertainty |
| Reactions in stars | Breakup from the virtual photons of the target (Bertulani and Baur) and detailed balance. Fragments and neutrons go through the player's setup. Nuclear breakup is a simple estimate |
| Accelerator | Energies from the bending power of the rings, space-charge limit after Laslett, resonance lines up to fourth order, beam lifetime from the gas pressure, multi-turn injection. Transmission, wear and failure rates are simple models. The size of the rings follows SIS18 and SIS100 at GSI/FAIR |
| Faults of the detectors | Invented, but of the kind that real beamtimes have |

Four quantities are open questions in real physics. Their values vary a little between campaigns, inside what is known:

- **Scalar glueball candidate f₀(1710):** mass and width around the values of the [Particle Data Group](https://pdg.lbl.gov/2026/listings/rpp2026-list-f0-1710.pdf). Its production rate is an assumption.
- **Dark photon:** may or may not exist in a campaign. If it does, its coupling lies near the limits of earlier searches, and its rate follows from the η.
- **Critical endpoint:** at 530 to 580 MeV baryon chemical potential, between the region that [lattice QCD](https://arxiv.org/abs/2502.10267) disfavours and the energies where [STAR](https://arxiv.org/abs/2612.12520) sees ordinary behaviour. The size of its signal is an assumption.
- **Helium burning, ¹²C(α,γ)¹⁶O:** an S-factor of 120 to 160 keV b at 300 keV, inside the 140 ± 21 of the [review by deBoer and others](https://arxiv.org/abs/1709.03144). The experiment follows the one with [¹⁶O at R³B](https://doi.org/10.1088/1742-6596/1668/1/012016).

The solar reaction ⁷Be(p,γ)⁸B uses S₁₇(0) = 20.5 eV b from [Solar Fusion III](https://arxiv.org/abs/2405.06470), and the breakup of ⁸B follows the [measurement at GSI](https://arxiv.org/abs/nucl-ex/0508014).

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
| `source/js/machine` | The accelerator career: physics, rules, faults and events, 3D site, control room |
| `source/js/game.js` | Rules: money, points, committee, saved games |
| `source/js/quests.js` | The six grand goals |
| `source/js/texts.js` | Plain-language texts and the introduction |

## License

MIT, see [LICENSE](LICENSE). The game includes [three.js](https://threejs.org) (MIT) and the [Barlow](https://github.com/jpt/barlow) typeface (SIL Open Font License); their licenses are in [`licenses`](licenses).
