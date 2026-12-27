// Faults, events and experiments of the accelerator career.
/* n: headline (% is the part), t: what the crew reports, auto: repaired without asking within [min, max] hours,
   o: choices. h hours, k cost in k€, rad: work inside the tunnel, spare: needs the spare part, now / ev: effects at once / after the repair, back: chance that the trouble returns, chance: [p, kind, part, text] */
export const FAULTS = {
  source: { n: '%: no beam', src: true, t: 'The arc went out and does not come back. The cathode has burned through.', o: [
    { t: 'Change the cathode now', h: 11, k: 14, ev: [['h.$', 'max', 0.95]] },
    { t: 'Restart it with a worn cathode', h: 2, k: 0, ev: [['h.$', 'min', 0.4]], back: 0, note: 'Little current, and it will go out again.' }] },
  rftrip: { n: 'RF trip in the linac', t: 'The protection switched an amplifier off. Reset and back to work.', auto: [0.4, 2] },
  tube: { n: 'An amplifier tube of the linac dies', t: 'One of the big transmitter tubes has lost its vacuum. It is as tall as a person and costs as much as a car.', o: [
    { t: 'Put in the spare tube', h: 15, k: 6, spare: true, ev: [['h.rf', 'max', 0.92]] },
    { t: 'Spread the load over the other amplifiers', h: 3, k: 0, now: [['h.rf', 'min', 0.32]], note: 'The linac loses more beam and the others age faster.' }] },
  psfail: { n: '%: a converter fails', t: 'Smell of burnt electronics in the supply hall, no flames. One converter module is gone and the magnets have no current.', o: [
    { t: 'Swap the module', h: 6, k: 4, spare: true, ev: [['h.$', 'max', 0.88]] },
    { t: 'Repair the module on the bench', h: 34, k: 9, ev: [['h.$', 'max', 0.8]] }] },
  water: { n: 'Water drips from a ring 1 magnet', t: 'A hose on a dipole coil leaks. A thousand amperes and a puddle do not go together, so the interlock stopped the ring.', o: [
    { t: 'Clamp the hose', h: 5, k: 1, rad: true, back: 0.45, ev: [['h.mag1', '+', -0.02]], note: 'May not hold.' },
    { t: 'Replace all hoses of this sector', h: 28, k: 11, rad: true, ev: [['h.mag1', '+', 0.12]] }] },
  coil: { n: 'Short circuit in a ring 1 dipole', from: 'short', t: 'Two turns inside the coil touch. The field of this magnet is wrong by a few per mille, enough to throw the beam onto resonances all around the ring.', o: [
    { t: 'Replace the magnet', h: 96, k: 45, rad: true, spare: true, ev: [['h.mag1', 'max', 0.95], ['hid.str1', '=', 1], ['hid.dqx1', '=', 0]], note: 'Twelve tonnes through a tunnel two metres wide.' },
    { t: 'Correct the field with trim coils', h: 14, k: 6, ev: [['hid.str1', '=', 3.2], ['hid.dqx1', '~', 0.02]], note: 'All resonances stay three times stronger until the magnet is replaced.' }] },
  smallshort: { n: 'A coil in ring 1 warms up on one side', from: 'short', t: 'The crew found it in time: the insulation between two turns is wearing through. The magnet still works.', o: [
    { t: 'Repair the insulation in the tunnel', h: 26, k: 9, rad: true, ev: [['hid.str1', 'min', 1.3], ['hid.dqx1', '*', 0.3], ['h.mag1', '+', 0.08]] },
    { t: 'Watch it and carry on', h: 0, k: 0, chance: [0.55, 'coil', 'mag1', 'The insulation gives way within the hour.'] }] },
  leak: { n: 'Vacuum leak in ring 1', from: 'leak', t: 'The valves have closed. Air enters through a crack in a bellows, and there are now ten thousand times more gas molecules in the beam’s way than there should be.', hit: [['vac.r1', 'max', 3e-9]], o: [
    { t: 'Seal it with vacuum varnish', h: 13, k: 2, rad: true, ev: [['vac.r1', '=', 2.2e-10]], note: 'Good enough for protons. Heavy ions will suffer until the ring is baked.' },
    { t: 'Open the ring, replace the bellows, bake the sector', h: 125, k: 32, rad: true, ev: [['vac.r1', '=', 2.5e-11], ['h.vac1', 'max', 0.9]] }] },
  smallleak: { n: 'A small leak in ring 1', from: 'leak', t: 'With helium and patience the crew found it: a flange that has loosened. The ring still holds.', o: [
    { t: 'Tighten the flange and pump down', h: 9, k: 2, rad: true, ev: [['vac.r1', '=', 3e-11], ['h.vac1', '+', 0.06]] },
    { t: 'Leave it until the next stop', h: 0, k: 0, now: [['vac.r1', '*', 1.5]], chance: [0.5, 'leak', 'vac1', 'The flange opens further.'] }] },
  hot: { n: 'Ring 1 magnets too hot', from: 'clog', t: 'The return water has passed 78 °C and the interlock opened. Either the magnets work too hard or the water does not flow as it should.', hit: [['heat', 'max', 12]], o: [
    { t: 'Clean the filters and flush the circuits', h: 18, k: 5, ev: [['heat', '=', 0], ['h.cool', 'max', 0.8]] },
    { t: 'Slow the ramps to 2.5 T/s and restart', h: 2, k: 0, now: [['K.ramp1', 'min', 2.5], ['heat', '*', 0.7]], note: 'Fewer cycles per hour for everybody.' }] },
  smallclog: { n: 'A filter in the cooling water is clogging', from: 'clog', t: 'Rust flakes. The flow has dropped by a fifth and nobody had noticed.', o: [
    { t: 'Change the filter during the next pause', h: 4, k: 1, ev: [['heat', '=', 0], ['h.cool', '+', 0.06]] },
    { t: 'Open the bypass and go on', h: 0, k: 0, now: [['heat', '*', 0.5], ['h.mag1', '+', -0.05]], note: 'Unfiltered water runs through the coils.' }] },
  pump: { n: 'The main cooling pump has stopped', t: 'A bearing has seized. Without water the whole facility has to go down within minutes.', o: [
    { t: 'Replace the bearing', h: 13, k: 12, ev: [['h.cool', 'max', 0.85]] },
    { t: 'Rent a mobile chiller', h: 5, k: 42, ev: [['h.cool', 'max', 0.7]], note: 'Comes on a truck.' }] },
  grid: { n: 'Lightning hits the grid', t: 'A dip of a tenth of a second. The lights only flicker, but every power supply, every RF station and half of the computers have switched off.', o: [
    { t: 'Restart step by step', h: 9, k: 0, ev: [] },
    { t: 'Restart everything at once', h: 3, k: 0, ev: [], chance: [0.35, 'psfail', 'ps1', 'One converter does not survive the inrush.'] }] },
  marten: { n: 'A marten in the substation', t: 'It bit into a 20 000 volt busbar. The transformer has disconnected itself. This has stopped bigger accelerators than yours.', o: [
    { t: 'Clean and test the busbar', h: 17, k: 8, ev: [['h.elec', '+', 0.05]] },
    { t: 'Switch to the reserve transformer', h: 6, k: 3, now: [['h.elec', '+', -0.1]], note: 'It is forty years old.' }] },
  ctl: { n: 'The control system hangs', t: 'All screens show the values of ten minutes ago. Somebody has to find out which of two thousand computers has stopped answering.', auto: [2, 9] },
  door: { n: 'A cave door was opened', t: 'Somebody forgot a screwdriver. The safety system dumped the beam, as it should.', auto: [0.4, 1.2], sec: 'b1', crew: 'inf' },
  spark: { n: '%: sparks', t: 'A hundred thousand volts across a few millimetres, and the wires are rough where the beam has eaten into them. It flashes over every few seconds.', o: [
    { t: 'Replace the septum', h: 88, k: 14, rad: true, spare: true, ev: [['h.$', 'max', 0.97], ['vac.r1', 'max', 4e-11]] },
    { t: 'Clean it with slow voltage training', h: 16, k: 0, ev: [['h.$', '+', 0.15]] },
    { t: 'Lower the voltage and go on', h: 1, k: 0, now: [['h.$', 'min', 0.35]], note: 'More beam hits the septum, which then radiates more.' }] },
  quench: { n: 'Quench in ring 2', t: 'A magnet got too warm and stopped being superconducting. Its energy went into resistors, part of the helium into the recovery line. Now it has to cool down again.', auto: [5, 11], hit: [['h.mag2', '+', -0.012]] },
  coldleak: { n: 'Helium leak inside ring 2', t: 'Somewhere inside the insulation vacuum, between a kilometre of pipes, helium escapes. You cannot get there without warming up.', o: [
    { t: 'More pumps, and live with it', h: 30, k: 40, ev: [['h.cryo', '*', 0.7], ['h.mag2', '*', 0.85]], note: 'The helium plant runs at its limit.' },
    { t: 'Warm up the sector, weld, cool down', h: 600, k: 190, ev: [['h.mag2', 'max', 0.97]], note: 'Three and a half weeks without ring 2.' }] },
  cryo: { n: 'The helium plant has stopped', t: 'A compressor lost oil pressure. The magnets of ring 2 stay cold for a few hours, then the pressure rises.', o: [
    { t: 'Repair with parts from the store', h: 38, k: 16, ev: [['h.cryo', 'max', 0.8]] },
    { t: 'Fly in the manufacturer', h: 17, k: 75, ev: [['h.cryo', 'max', 0.9]] }] },
  target: { n: 'The production target is cracked', t: 'The camera shows a line across the graphite wheel. Pions, kaons and rare isotopes come from there.', o: [
    { t: 'Replace it with the manipulator', h: 26, k: 8, spare: true, ev: [['h.pt', 'max', 0.98]], note: 'Too radioactive for hands.' },
    { t: 'Keep using the good half', h: 1, k: 0, now: [['h.pt', 'min', 0.3]], note: 'Fewer secondary particles.' }] },
};
/* h headline, t text, if: condition, o: answers with text, cost k, effects ev, r reply, p: [chance, good effects, bad effects, good reply, bad reply] */
const beam = S => S.users.some(u => u.state === 'run');
export const EVENTS = [
  { id: 'price', h: 'Electricity becomes expensive', t: 'A cold front and little wind: the price has doubled for some weeks. The accelerator uses as much power as a small town.', o: [{ t: 'Carry on, physics comes first', ev: [['price', '=', 1.9], ['mood.u', '+', 3]] }, { t: 'Slow the ramps to save power', ev: [['price', '=', 1.9], ['K.ramp1', 'min', 3], ['mood.u', '+', -3], ['mood.d', '+', 4]] }] },
  { id: 'minister', h: 'The minister wants to see the ring', t: 'She has an hour on Thursday and would like to stand next to a magnet. That means switching off and opening the tunnel.', if: beam, o: [{ t: 'Open the tunnel', ev: [['mood.d', '+', 9], ['mood.u', '+', -5]], r: 'Good pictures in the newspaper. The experiments lose half a day.' }, { t: 'Show the control room instead', p: [0.6, [['mood.d', '+', 6]], [['mood.d', '+', -4]], 'She stays two hours and wants to know everything about the tune diagram.', 'She is polite. The directorate is not.'] }] },
  { id: 'extend', h: 'One more week, please', t: 'An experiment has found something odd in its last hours of data. It asks for three extra days, which another group would lose.', if: beam, o: [{ t: 'Grant the days', p: [0.55, [['mood.u', '+', 6]], [['mood.u', '+', -4]], 'The signal is real. Even the group that waited is impressed.', 'It was a loose cable. The group that waited is not amused.'] }, { t: 'Keep to the schedule', ev: [['mood.u', '+', -2], ['mood.d', '+', 2]] }] },
  { id: 'spill', h: 'The spill is spiky', t: 'The spectrometer group sends a plot: half of the beam arrives in needles a tenth of a millisecond wide and blinds their detector.', if: S => beam(S) && !S.up.spill, o: [{ t: 'Send an operator to work on the supplies', k: 12, ev: [['h.ps1', '+', 0.12], ['mood.u', '+', 3]] }, { t: 'Explain that this is how the machine is', ev: [['mood.u', '+', -5]] }] },
  { id: 'heat', h: 'Heat wave', t: 'Thirty-eight degrees for a week. The cooling towers no longer reach their temperature.', if: S => { const w = Math.floor(S.h / 168) % 52; return w > 18 && w < 36; }, o: [{ t: 'Sprinkle the towers with well water', k: 9, ev: [['heat', '+', 4]] }, { t: 'Do nothing', ev: [['heat', '+', 14]] }] },
  { id: 'phish', h: 'A strange e-mail', t: 'Three colleagues have entered their passwords on a page that was not ours. The control network could be next.', o: [{ t: 'Separate the control network for a day', k: 5, ev: [['h.ctl', '+', 0.1], ['mood.u', '+', -2]] }, { t: 'Change the passwords and hope', p: [0.6, [], [['h.ctl', '+', -0.4], ['mood.d', '+', -5]], 'Nothing happens.', 'Somebody was in the archive server. Weeks of cleaning up.'] }] },
  { id: 'spare', h: 'A neighbour needs help', t: 'Another laboratory has lost a converter and asks for your spare. Their users have been waiting for a week.', if: S => (S.spares.ps1 || 0) > 0, o: [{ t: 'Lend it', ev: [['spares.ps1', '+', -1], ['mood.d', '+', 6], ['money', '+', 20]], r: 'They will remember. Your store has one converter less.' }, { t: 'Regret', ev: [['mood.d', '+', -2]] }] },
  { id: 'talent', h: 'Your best operator has an offer', t: 'She can tune the ring in her sleep. A company builds medical accelerators and pays half as much again.', o: [{ t: 'Make a counter-offer', k: 45, ev: [['mood.d', '+', 1]], r: 'She stays.' }, { t: 'Wish her well', ev: [['tired', '+', 0.25]], r: 'The others take over her shifts.' }] },
  { id: 'open', h: 'Open day', t: 'Ten thousand visitors would come. The crews would have to clean, build barriers and explain for a weekend.', o: [{ t: 'Open the gates', k: 25, ev: [['mood.d', '+', 8], ['tired', '+', 0.12]], r: 'The queue for the linac reaches the car park.' }, { t: 'Next year', ev: [['mood.d', '+', -2]] }] },
  { id: 'cheap', h: 'Second-hand magnets', t: 'A closed accelerator gives away its magnets. The dipoles would fit ring 1, one of them as a spare.', if: S => !(S.spares.mag1 > 0), o: [{ t: 'Pay for the transport', k: 60, ev: [['spares.mag1', '=', 1]], r: 'Twelve tonnes of spare magnet stand in the yard.' }, { t: 'No room', ev: [] }] },
  { id: 'dose', h: 'A dosimeter shows too much', t: 'The badge of a technician is over the monthly limit. It may have been left in the tunnel overnight.', o: [{ t: 'Investigate and report it', k: 6, ev: [['mood.d', '+', -1], ['dose', '+', 0.3]], r: 'It had been left on a magnet. The authority praises the report.' }, { t: 'Settle it internally', p: [0.5, [], [['mood.d', '+', -14]], 'Nobody asks.', 'The authority finds out. That is worse than any dose.'] }] },
  { id: 'medic', h: 'A clinic asks for carbon beam', t: 'They would like to test a treatment plan for a tumour next to the optic nerve. It takes a night.', if: beam, o: [{ t: 'Give them the night', ev: [['mood.d', '+', 6], ['mood.u', '+', -1], ['money', '+', 30]] }, { t: 'No free time', ev: [['mood.d', '+', -4]] }] },
  { id: 'budget', h: 'Budget freeze', t: 'The ministry holds back money until autumn. The directorate asks every department for a contribution.', o: [{ t: 'Give back 150 k€', k: 150, ev: [['mood.d', '+', 7]] }, { t: 'Explain what would break first', p: [0.5, [['mood.d', '+', 2]], [['mood.d', '+', -8]], 'Your list of worn parts convinces them.', 'They have heard such lists before.'] }] },
  { id: 'noise', h: 'The neighbours hear a hum', t: 'The cooling towers can be heard in the village at night.', o: [{ t: 'Build a wall of sound absorbers', k: 35, ev: [['mood.d', '+', 4]] }, { t: 'Run the fans at half speed after ten', ev: [['heat', '+', 6], ['mood.d', '+', 2]] }] },
];
/* Experiments. cave, sp beam ion, E energy (GeV per nucleon), want: particles per second on their target, duty: how smooth, spill: seconds, len: weeks, stars: weight, up: upgrade they need */
export const USERS = [
  { id: 'dense1', n: 'Dense matter, gold on gold', cave: 'A', ring: 1, sp: 'Au', E: 1.22, want: 8e7, spill: 8, duty: 0.68, len: [4, 6], stars: 3, t: 'Squeezes gold nuclei together and looks at what comes out. Needs long, smooth spills.' },
  { id: 'dense2', n: 'Dense matter, silver on silver', cave: 'A', ring: 1, sp: 'Ag', E: 1.58, want: 9e7, spill: 8, duty: 0.66, len: [3, 5], stars: 2, t: 'The same with a medium-sized nucleus, for comparison.' },
  { id: 'prot', n: 'Proton reference run', cave: 'A', ring: 1, sp: 'p', E: 4.5, want: 1e10, spill: 4, duty: 0.6, len: [2, 4], stars: 1, t: 'Protons on hydrogen, to know what a single collision looks like.' },
  { id: 'rib1', n: 'Reactions of the stars', cave: 'F', ring: 1, sp: 'C', E: 1.5, want: 3.4e3, spill: 2, duty: 0.4, len: [4, 6], stars: 3, kind: 'rib', t: 'Needs boron-8, made from carbon in the fragment separator. Every carbon ion counts.' },
  { id: 'rib2', n: 'New nuclei, very neutron-rich', cave: 'F', ring: 1, sp: 'Au', E: 1.1, want: 140, spill: 2, duty: 0.4, len: [4, 7], stars: 3, kind: 'rib', t: 'Breaks gold into pieces that have never been seen. Lives from intensity.' },
  { id: 'rib3', n: 'Shapes of tin nuclei', cave: 'F', ring: 1, sp: 'Ag', E: 1.2, want: 210, spill: 2, duty: 0.4, len: [3, 5], stars: 2, kind: 'rib', t: 'Fragments of silver, stopped and watched while they glow.' },
  { id: 'bio', n: 'Tumour therapy with carbon', cave: 'M', ring: 1, sp: 'C', E: 0.4, want: 5e7, spill: 3, duty: 0.55, len: [2, 5], stars: 2, t: 'Little beam, low energy, but it has to arrive on time. The cells are only alive today.' },
  { id: 'space', n: 'Electronics for space', cave: 'M', ring: 1, sp: 'Au', E: 0.8, want: 2e5, spill: 5, duty: 0.5, len: [2, 3], stars: 1, t: 'Tests satellite chips with the iron and gold of cosmic rays.' },
  { id: 'mat', n: 'Matter under pressure', cave: 'M', ring: 1, sp: 'Ag', E: 0.9, want: 2e9, spill: 1, duty: 0.3, len: [2, 3], stars: 2, t: 'Heats a crystal in a diamond press with one dense pulse of ions.' },
  { id: 'pion1', n: 'Pions on protons', cave: 'P', ring: 1, sp: 'C', E: 1.95, want: 3.4e5, spill: 3, duty: 0.5, len: [3, 5], stars: 2, kind: 'pi', t: 'Negative pions from a carbon beam. The spectrometer studies how they excite a proton.' },
  { id: 'pion2', n: 'Rare decays of the eta', cave: 'P', ring: 1, sp: 'p', E: 4.5, want: 1.0e6, spill: 3, duty: 0.5, len: [3, 5], stars: 2, kind: 'pi', t: 'Protons make the pions here. High current, short cycles.' },
  { id: 'heavy', n: 'Superheavy elements', cave: 'L', ring: 0, sp: 'Ag', E: 0.005, want: 6e11, spill: 0, duty: 0.5, len: [6, 12], stars: 2, t: 'Fires at a thin foil for weeks and waits for a single atom of a new element. Takes the pulses of the linac that ring 1 does not need.' },
  { id: 'chem', n: 'Chemistry of heavy atoms', cave: 'L', ring: 0, sp: 'C', E: 0.005, want: 4e12, spill: 0, duty: 0.5, len: [4, 8], stars: 1, t: 'Makes atoms that live for seconds and asks them what they bind to.' },
  { id: 'cbm1', n: 'Densest matter, gold at 10 A GeV', cave: 'C', ring: 2, sp: 'Au', E: 10, want: 2.2e9, spill: 10, duty: 0.66, len: [4, 7], stars: 3, t: 'Ten million collisions per second, the reason why ring 2 was built.' },
  { id: 'cbm2', n: 'Energy scan with gold', cave: 'C', ring: 2, sp: 'Au', E: 6, want: 1.2e9, spill: 8, duty: 0.62, len: [3, 5], stars: 3, t: 'The same collisions at a lower energy, in search of the critical point.' },
  { id: 'cbm3', n: 'Charm with protons', cave: 'C', ring: 2, sp: 'p', E: 29, want: 1e11, spill: 8, duty: 0.6, len: [3, 5], stars: 2, t: 'Protons at full energy make charmed particles just above their threshold.' },
  { id: 'kaon1', n: 'Nuclei with two strange quarks', cave: 'K', ring: 2, sp: 'p', E: 29, want: 1.7e4, spill: 4, duty: 0.5, len: [4, 6], stars: 3, kind: 'K', t: 'Negative kaons carry strangeness into a nucleus. Only one in twenty million protons makes a usable one.' },
  { id: 'kaon2', n: 'Kaonic atoms', cave: 'K', ring: 2, sp: 'p', E: 25, want: 1.2e4, spill: 4, duty: 0.5, len: [3, 5], stars: 2, kind: 'K', t: 'A kaon takes the place of an electron and circles the nucleus a thousand times closer.' },
];
/* one or two plain sentences on every section of the machine */
export const PLAINM = {
  src: 'Every beam starts as a gas or a pinch of metal dust. An electric arc strips electrons off the atoms and makes ions that electric fields can grab.',
  lin: 'A row of metal tubes with a radio wave between them. The ions surf on the wave and gain speed at every gap.',
  l1: 'A pipe with small magnets that aim the beam. It has to enter the ring at the right place and angle, to a tenth of a degree.',
  r1: 'The ions circle a million times per second while the magnets grow stronger and a radio wave pushes. In half a second they reach nearly the speed of light.',
  l2: 'Carries the beam from ring 1 to ring 2. Four fillings of ring 1 make one of ring 2.',
  r2: 'Five times as long and superconducting. The magnets sit at 269 degrees below zero and take the beam to ten times the energy.',
  b1: 'Magnets send the beam to the halls. Some of it hits a target first: out come pions, kaons or rare isotopes, sorted and steered to their experiments.',
};
export const GLOSS = [
  ['Tune', 'How often a particle swings from side to side during one turn. If it swings exactly four and a half times, it meets every imperfection at the same moment again and again, like a child on a swing that is pushed in rhythm, and flies out.'],
  ['Space charge', 'All ions carry the same charge and push each other away. The denser the beam, the stronger the push. This sets the limit on how much beam fits into a ring.'],
  ['Supercycle', 'The timetable of the magnets. They go up and down for one experiment, then for the next, and start again. That is how one ring serves many.'],
  ['Spill', 'The seconds in which the ring hands out its beam to an experiment, turn by turn, as evenly as possible.'],
  ['Septum', 'A wall thinner than paper between the circulating beam and the exit. What crosses it leaves the ring.'],
  ['Quench', 'A superconducting magnet that gets a little too warm suddenly has resistance again. All its energy turns into heat within a second.'],
  ['Activation', 'Lost beam makes the magnets themselves radioactive for days. Clean tuning is what lets people repair things soon.'],
  ['Availability', 'The share of the promised hours in which beam was really there. Good facilities reach 85 to 90 percent.'],
];
export const MINTRO = `<h2>The accelerator in two minutes</h2><svg class="ix" viewBox="0 0 720 200" role="img" aria-label="Ion source, linear accelerator, small ring, large ring and experiments"><g fill="none" stroke="#17392f" stroke-width="3.5"><path d="M66 60h132"/><circle cx="238" cy="100" r="40"/><circle cx="430" cy="92" r="76"/><path d="M262 68C300 30 330 22 372 43" /><path d="M250 138C330 190 470 186 560 168"/><path d="M470 156C520 172 560 140 600 112"/></g><rect x="28" y="44" width="38" height="32" rx="3" fill="#c42d1f"/><g fill="#2c6753"><rect x="82" y="50" width="16" height="20"/><rect x="106" y="50" width="16" height="20"/><rect x="130" y="50" width="16" height="20"/><rect x="154" y="50" width="16" height="20"/></g><path d="M198 60L205 78" stroke="#17392f" stroke-width="3.5"/><g fill="#f4b400"><rect x="560" y="150" width="44" height="34" rx="3"/><rect x="600" y="92" width="44" height="34" rx="3"/></g><g font-family="Barlow, Arial, sans-serif" font-size="15" font-weight="600" fill="#15211d" text-anchor="middle"><text x="47" y="34">Source</text><text x="126" y="34">Linac</text><text x="238" y="105">Ring 1</text><text x="430" y="97">Ring 2</text><text x="652" y="172" text-anchor="start">Halls</text></g></svg>
<ol class="intro"><li><b>Make ions.</b> A source strips electrons off atoms: protons and carbon in one, silver and gold in the other.</li><li><b>Give them a first push.</b> The linear accelerator brings them to a fifth of the speed of light and shoots them into ring 1.</li><li><b>Round and round.</b> In a ring the same accelerating gap is used a million times. The magnets must grow in step with the energy, or the beam hits the wall.</li><li><b>Hand them out.</b> Ring 1 sends beam to the halls or into ring 2, five times as long, for ten times the energy. Several experiments run in turn, each with its own ion and energy.</li><li><b>Keep it alive.</b> Settings drift, magnets age, water leaks. In summer and winter you open the tunnel and repair. The rest of the year the experiments count every hour.</li></ol>`;
