import type { Chore, DailyChore, Extra, Reward, Wish } from './types'

// The base catalogue, as in docs/catalogue.md: change both together

const daily = (
  id: string,
  name: string,
  small: [times: number, bonus: number],
  full: [times: number, bonus: number],
  occasions: number | null,
): DailyChore => ({
  kind: 'daily',
  id,
  name,
  active: true,
  childIds: [],
  steps: [small, full].map(([times, bonus]) => ({ times, bonus })),
  occasions,
})
const extra = (id: string, name: string, price: number): Extra => ({
  kind: 'extra',
  id,
  name,
  active: true,
  price,
})
const reward = (
  id: string,
  name: string,
  price: number,
  more: Partial<Pick<Reward, 'minutes' | 'limit'>> = {},
): Reward => ({ id, name, active: true, price, minutes: null, limit: null, ...more })

const DAILY: DailyChore[] = [
  daily('table', 'Mettre ou débarrasser la table', [3, 4], [5, 10], 14),
  daily('bed', 'Faire son lit', [3, 2], [5, 5], null),
  daily('bedroom', 'Ranger sa chambre', [1, 3], [2, 6], null),
  daily('basket', 'Mettre son linge au sale', [3, 1], [5, 3], null),
  daily('shoes', 'Ranger ses chaussures et son manteau', [3, 1], [5, 3], null),
  daily('schoolbag', 'Préparer son cartable la veille', [2, 2], [4, 5], null),
  daily('morning', 'Se préparer le matin sans rappel', [3, 3], [5, 8], null),
  daily('teeth', 'Se brosser les dents sans rappel', [5, 2], [7, 5], null),
  daily('feed-pet', "Nourrir l'animal", [3, 3], [6, 8], 7),
  daily('cat', "S'occuper du chat", [3, 4], [5, 10], 14),
  daily('plants', 'Arroser les plantes', [1, 2], [2, 4], 2),
  daily('empty-dishwasher', 'Vider le lave-vaisselle', [2, 4], [3, 8], 7),
  daily('cook-together', 'Cuisiner avec un parent', [1, 4], [2, 10], 7),
  daily('cook-alone', 'Cuisiner seul', [1, 6], [2, 15], 7),
]

const EXTRAS: Extra[] = [
  extra('dishwasher', 'Vider le lave-vaisselle', 3),
  extra('dishes', 'Faire la vaisselle', 5),
  extra('vacuum', "Passer l'aspirateur dans une pièce", 5),
  extra('cook', 'Cuisiner le dîner avec un parent', 8),
  extra('car', 'Laver la voiture', 15),
  extra('bins', 'Sortir les poubelles', 2),
  extra('shopping', 'Ranger les courses', 3),
  extra('hang-washing', 'Étendre le linge', 4),
  extra('fold-washing', 'Plier le linge', 5),
  extra('mop', 'Passer la serpillière dans une pièce', 6),
  extra('bathroom', 'Nettoyer la salle de bain', 10),
  extra('windows', "Laver les vitres d'une pièce", 8),
  extra('cake', 'Faire un gâteau pour tout le monde', 8),
  extra('walk-dog', 'Promener le chien', 4),
  extra('litter', 'Nettoyer la litière ou la cage', 5),
  extra('weed', 'Désherber', 8),
  extra('leaves', 'Ramasser les feuilles', 8),
  extra('lawn', 'Tondre la pelouse', 15),
  extra('homework', 'Aider son frère ou sa sœur pour ses devoirs', 5),
  extra('toys', 'Trier des jouets à donner', 10),
]

const REWARDS: Reward[] = [
  reward('screen', "30 min d'écran", 5, { minutes: 30, limit: { times: 2, per: 'day' } }),
  reward('console', '1 h de console', 10, { minutes: 60, limit: { times: 1, per: 'day' } }),
  reward('film', 'Choisir le film', 5),
  reward('episode', 'Un épisode de plus', 4, { limit: { times: 1, per: 'day' } }),
  reward('film-night', 'Soirée film et pop-corn', 15, { limit: { times: 1, per: 'week' } }),
  reward('ride', 'Aller chez un copain', 10),
  reward('pyjama', 'Soirée pyjama', 40),
  reward('invite-friend', "Inviter un copain l'après-midi", 12),
  reward('playground', 'Aller au parc de son choix', 8),
  reward('pool', 'Aller à la piscine', 25),
  reward('outing', 'Une sortie seul avec un parent', 25),
  reward('cinema', 'Aller au cinéma', 40),
  reward('bowling', 'Aller au bowling', 45),
  reward('dinner', 'Choisir le dîner', 8, { limit: { times: 1, per: 'week' } }),
  reward('dessert', 'Choisir le dessert', 5),
  reward('pancakes', 'Soirée crêpes', 12, { limit: { times: 1, per: 'week' } }),
  reward('breakfast', 'Petit déjeuner au lit', 12),
  reward('pizza', 'Soirée pizza ou burger', 25, { limit: { times: 1, per: 'week' } }),
  reward('story', 'Une histoire de plus', 3, { limit: { times: 1, per: 'day' } }),
  reward('music', 'Choisir la musique en voiture', 3),
  reward('bedtime', 'Se coucher 30 minutes plus tard', 8, { limit: { times: 1, per: 'week' } }),
  reward('camping', 'Camper dans le salon', 20),
  reward('sunday', "Choisir l'activité du dimanche", 20, { limit: { times: 1, per: 'week' } }),
]

const wish = (name: string, euros: number): Wish => ({ name, price: euros * 100 })

/** What a child can want to buy with their euros, the cheapest first. */
export const baseWishes: Wish[] = [
  wish('Autocollants', 4),
  wish('Petite voiture', 4),
  wish('Booster de cartes (Pokémon, Magic…)', 6),
  wish('Manga', 7),
  wish('Livre', 10),
  wish('Figurine', 10),
  wish('BD', 12),
  wish('Puzzle', 12),
  wish('Crayons et feutres', 12),
  wish('Petit Lego', 15),
  wish('Peluche', 15),
  wish('Ballon', 15),
  wish('Jeu de société', 25),
  wish('Maquette', 25),
  wish('Grand Lego', 30),
  wish('Casque audio', 30),
  wish('Montre', 30),
  wish('Sac à dos', 35),
  wish('Skateboard', 45),
  wish('Jeu vidéo', 50),
  wish('Trottinette', 60),
]

/** What a new family starts with; the rest is one tap away. */
const STARTER = new Set([
  'table',
  'bed',
  'dishwasher',
  'dishes',
  'vacuum',
  'cook',
  'car',
  'screen',
  'console',
  'film',
  'ride',
  'pyjama',
  'dinner',
])

/** The chores of the catalogue, the daily ones being for these children. */
export const baseChores = (childIds: string[]): Chore[] => [
  ...DAILY.map((chore) => ({ ...chore, childIds })),
  ...EXTRAS,
]
export const baseRewards = (): Reward[] => REWARDS

export const starterChores = (childIds: string[]): Chore[] =>
  baseChores(childIds).filter(({ id }) => STARTER.has(id))
export const starterRewards = (): Reward[] => REWARDS.filter(({ id }) => STARTER.has(id))
