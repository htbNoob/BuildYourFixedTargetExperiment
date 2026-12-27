# Beamtime

A 3D game about running a fixed-target particle physics experiment.

**[Play it in the browser](https://htbnoob.github.io/BuildYourFixedTargetExperiment/)**

![A six-sector spectrometer in the target hall](docs/screenshot.jpg)

You are the lead scientist. Buy detectors and magnets, place them freely around the target, cable them to the readout and apply for beamtime. Then fit the spectra, identify the particles and publish. Good papers bring money, points and better beams.

- Photon, proton, pion, kaon, silver, gold and lead beams
- Flat walls, barrels, sector detectors and balls of crystals
- 38 particles and nuclei to find, hypernuclei among them, and the temperature, flow and fluctuations of hot nuclear matter
- Five grand goals that win the game, among them the glueball, the dark photon and the critical endpoint of nuclear matter

The physics is simplified for play. Production rates and detector responses follow known trends, but they are not a substitute for a real simulation. The glueball, the dark photon and the critical endpoint are placed at random in every campaign.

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
| `source/js/ui` | Panels: shop, proposal, run, analysis, papers, goals |
| `source/js/game.js` | Rules: money, points, committee, saved games |
| `source/js/quests.js` | The five grand goals |

## License

MIT, see [LICENSE](LICENSE). The game includes [three.js](https://threejs.org) (MIT) and the [Barlow](https://github.com/jpt/barlow) typeface (SIL Open Font License); their licenses are in [`licenses`](licenses).
