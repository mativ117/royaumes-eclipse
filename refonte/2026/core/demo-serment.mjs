/** Simulation de règles proposée, sans rendu, audio, physique ou scène 3D. */
import { createSerment, applySerment, getSermentRoutes } from './serment.mjs';

function run(commands) {
  let state = createSerment();
  const events = [];
  for (const command of commands) {
    const result = applySerment(state, command);
    if (!result.ok) throw new Error(`Démo refusée : ${result.error}`);
    state = result.state; events.push(...result.events);
  }
  return { state, events, accessibleRoutes: getSermentRoutes(state) };
}
const common = [
  { type: 'posture-hit', amount: 35, at: 0 },
  { type: 'advance', to: .45 },
  { type: 'posture-hit', amount: 25, at: .45 },
];
const released = run([...common,
  { type: 'advance', to: 1 },
  { type: 'release', actor: { x: 1.5, y: 0, z: 0 } },
]);
const broken = run([...common, { type: 'damage', amount: 120, at: .45 }]);
console.log('SIMULATION DE RÈGLES — proposition de refonte 2026, PAS une séquence jouable 3D.');
console.log(JSON.stringify({
  scenario: 'Même gardien, même personne, même passerelle ; deux résolutions locales distinctes.',
  scope: 'Pas de rendu, d’animation, de son, de collision d’arme ou de preuve de qualité AAA.',
  released, broken,
}, null, 2));
