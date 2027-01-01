import type { Chore, DailyChore, Extra, Reward, Wish } from './types'

// The base catalogue, as in docs/catalogue.md: change both together. Its scale: 40 goBilles are a month of goals

const daily = (
  id: string,
  name: string,
  /** From this many times in a week, the bonus is this much. A small chore has the full one only. */
  bonuses: Record<number, number>,
  occasions: number | null,
): DailyChore => ({
  kind: 'daily',
  id,
  name,
  active: true,
  childIds: [],
  steps: Object.entries(bonuses).map(([times, bonus]) => ({ times: Number(times), bonus })),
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
  daily('table', 'Mettre ou débarrasser la table', { 3: 1, 5: 3 }, 14),
  daily('bed', 'Faire son lit', { 3: 1, 5: 2 }, null),
  daily('bedroom', 'Ranger sa chambre', { 1: 1, 2: 2 }, null),
  daily('basket', 'Mettre son linge au sale', { 5: 1 }, null),
  daily('shoes', 'Ranger ses chaussures et son manteau', { 5: 1 }, null),
  daily('schoolbag', 'Préparer son cartable la veille', { 2: 1, 4: 2 }, null),
  daily('morning', 'Se préparer le matin sans rappel', { 3: 1, 5: 3 }, null),
  daily('teeth', 'Se brosser les dents sans rappel', { 5: 1, 7: 2 }, null),
  daily('feed-pet', "Nourrir l'animal", { 3: 1, 6: 3 }, 7),
  daily('cat', "S'occuper du chat", { 3: 1, 5: 3 }, 14),
  daily('plants', 'Arroser les plantes', { 2: 1 }, 2),
  daily('empty-dishwasher', 'Vider le lave-vaisselle', { 2: 1, 3: 3 }, 7),
  daily('cook-together', 'Cuisiner avec un parent', { 1: 1, 2: 3 }, 7),
  daily('cook-alone', 'Cuisiner seul', { 1: 2, 2: 4 }, 7),
]

const EXTRAS: Extra[] = [
  extra('dishwasher', 'Vider le lave-vaisselle', 1),
  extra('dishes', 'Faire la vaisselle', 1),
  extra('vacuum', "Passer l'aspirateur dans une pièce", 1),
  extra('cook', 'Cuisiner le dîner avec un parent', 2),
  extra('car', 'Laver la voiture', 4),
  extra('bins', 'Sortir les poubelles', 1),
  extra('shopping', 'Ranger les courses', 1),
  extra('hang-washing', 'Étendre le linge', 1),
  extra('fold-washing', 'Plier le linge', 1),
  extra('mop', 'Passer la serpillière dans une pièce', 2),
  extra('bathroom', 'Nettoyer la salle de bain', 3),
  extra('windows', "Laver les vitres d'une pièce", 2),
  extra('cake', 'Faire un gâteau pour tout le monde', 2),
  extra('walk-dog', 'Promener le chien', 1),
  extra('litter', 'Nettoyer la litière ou la cage', 1),
  extra('weed', 'Désherber', 2),
  extra('leaves', 'Ramasser les feuilles', 2),
  extra('lawn', 'Tondre la pelouse', 4),
  extra('homework', 'Aider son frère ou sa sœur pour ses devoirs', 1),
  extra('toys', 'Trier des jouets à donner', 3),
]

const REWARDS: Reward[] = [
  reward('screen', "30 min d'écran", 2, { minutes: 30, limit: { times: 2, per: 'day' } }),
  reward('console', '1 h de console', 4, { minutes: 60, limit: { times: 1, per: 'day' } }),
  reward('film', 'Choisir le film', 2),
  reward('episode', 'Un épisode de plus', 1, { limit: { times: 1, per: 'day' } }),
  reward('film-night', 'Soirée film et pop-corn', 8, { limit: { times: 1, per: 'week' } }),
  reward('ride', 'Aller chez un copain', 8),
  reward('pyjama', 'Soirée pyjama', 40),
  reward('invite-friend', "Inviter un copain l'après-midi", 10),
  reward('playground', 'Aller au parc de son choix', 4),
  reward('pool', 'Aller à la piscine', 20),
  reward('outing', 'Une sortie seul avec un parent', 20),
  reward('cinema', 'Aller au cinéma', 30),
  reward('bowling', 'Aller au bowling', 40),
  reward('dinner', 'Choisir le dîner', 4, { limit: { times: 1, per: 'week' } }),
  reward('dessert', 'Choisir le dessert', 2),
  reward('pancakes', 'Soirée crêpes', 6, { limit: { times: 1, per: 'week' } }),
  reward('breakfast', 'Petit déjeuner au lit', 6),
  reward('pizza', 'Soirée pizza ou burger', 15, { limit: { times: 1, per: 'week' } }),
  reward('story', 'Une histoire de plus', 1, { limit: { times: 1, per: 'day' } }),
  reward('music', 'Choisir la musique en voiture', 1),
  reward('bedtime', 'Se coucher 30 minutes plus tard', 4, { limit: { times: 1, per: 'week' } }),
  reward('camping', 'Camper dans le salon', 20),
  reward('sunday', "Choisir l'activité du dimanche", 15, { limit: { times: 1, per: 'week' } }),
  reward('bubble-bath', 'Un bain moussant', 2),
  reward('snack', 'Un goûter spécial', 3),
  reward('pillow-fight', "Une bataille d'oreillers", 2),
  reward('board-game', 'Un jeu de société avec un parent', 3),
  reward('fort', 'Construire une cabane dans le salon', 5),
  reward('bike', 'Une balade à vélo', 5),
  reward('play-together', 'Jouer à la console avec un parent', 5),
  reward('picnic', 'Un pique-nique', 10),
  reward('day-off', 'Une journée sans corvée', 15, { limit: { times: 1, per: 'week' } }),
  reward('ice-rink', 'Patinoire, escalade ou trampoline', 40),
  // The big ones: one month of goals, two, or three
  reward('restaurant', 'Choisir le restaurant', 40),
  reward('pyjama-party', 'Soirée pyjama avec deux copains', 80),
  reward('my-day', 'Une journée où je décide de tout', 80),
  reward('my-room', 'Décorer sa chambre', 80),
  reward('zoo', "Aller au zoo ou à l'aquarium", 80),
  reward('parent-day', 'Une journée seul avec un parent', 80),
  reward('theme-park', "Aller au parc d'attractions", 120),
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

/** What an amount of euros is worth, from the smallest to the biggest: for a child who saves without knowing for what. */
export const chestIdeas: Wish[] = [
  wish('Manga', 7),
  wish('BD', 12),
  wish('Jeu de société', 25),
  wish('Skateboard', 45),
  wish('Trottinette', 60),
  wish('Très grand Lego', 100),
  wish("Console d'occasion", 150),
  wish('Vélo', 200),
  wish('Tablette', 300),
  wish('Console neuve', 450),
  wish('Ordinateur', 600),
]

/** What a new family starts with; the rest is one tap away. */
const STARTER = new Set([
  'table',
  'bed',
  'bedroom',
  'morning',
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
