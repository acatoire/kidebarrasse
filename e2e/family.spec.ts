import { expect, test, type Browser, type Page } from '@playwright/test'

import { bePhone, startWorker } from './worker'

// Real accounts, against the Firebase emulators and the real firestore.rules

/** Each person has their own browser, like their own phone. */
const person = async (browser: Browser) => (await browser.newContext()).newPage()

async function signIn(page: Page, name: string) {
  // With the emulators, the app asks for an address in place of Google's window. A new one each time: a test that runs
  // again must not find the families of the time before
  const address = `${name}-${crypto.randomUUID()}@example.org`
  page.once('dialog', (dialog) => dialog.accept(address))
  await page.getByRole('button', { name: 'Se connecter avec Google' }).click()
}

const upToDate = (page: Page) =>
  expect(page.getByRole('heading', { name: 'Tout est à jour' })).toBeVisible()

async function createFamily(page: Page, name: string, children: string[]) {
  await expect(page.getByRole('heading', { name: 'Nouvelle famille' })).toBeVisible()
  await page.getByLabel('Le nom de la famille').fill(name)
  for (const [i, child] of children.entries()) {
    if (i > 0) await page.getByRole('button', { name: 'Ajouter un enfant' }).click()
    await page
      .getByRole('group', { name: `Enfant ${i + 1}` })
      .getByLabel('Prénom')
      .fill(child)
  }
  await page.getByRole('button', { name: 'Créer la famille' }).click()
  await upToDate(page)
}

/** An adult with a new family. */
async function parent(browser: Browser, name: string, family: string, children: string[]) {
  const page = await person(browser)
  await page.goto('/')
  await signIn(page, name)
  await createFamily(page, family, children)
  return page
}

const go = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click()

async function inviteLink(page: Page): Promise<string> {
  await go(page, 'Réglages')
  await page.getByRole('button', { name: 'Inviter un adulte' }).click()
  return page.getByLabel('Le lien à envoyer').inputValue()
}

/** Someone else joins through a link. */
async function join(browser: Browser, name: string, link: string) {
  const page = await person(browser)
  await page.goto(link)
  await signIn(page, name)
  await page.getByRole('button', { name: 'Rejoindre' }).click()
  await upToDate(page)
  return page
}

async function tick(page: Page, child: string, chore: string) {
  await page.getByRole('button', { name: child, exact: true }).click()
  // Its button also says what it is worth
  await page.getByRole('button', { name: new RegExp(`^${chore} `) }).click()
  await expect(page.getByText(`${chore} : noté pour ${child}.`)).toBeVisible()
}

/** An adult shows their family on a device without an account. */
async function linkTablet(tablet: Page, adult: Page) {
  await tablet.goto('/appareil')
  await tablet.getByRole('button', { name: 'Préparer cet appareil' }).click()
  await adult.goto(await tablet.getByLabel('Ou ouvre cette adresse').inputValue())
  await adult.getByRole('button', { name: 'Relier' }).click()
  await expect(adult.getByText('Tablette, tous les enfants')).toBeVisible()
}

const flask = (page: Page, child: string, which: 'goBilles' | 'euros') =>
  page
    .getByRole('region', { name: child })
    .locator('.flask strong')
    .nth(which === 'euros' ? 1 : 0)

test('two adults share a family, and one of them has a second one', async ({ browser }) => {
  const alix = await parent(browser, 'alix', 'La tribu', ['Sacha', 'Lou'])
  const link = await inviteLink(alix)
  const billie = await join(browser, 'billie', link)

  // The invite works once
  const charlie = await person(browser)
  await charlie.goto(link)
  await signIn(charlie, 'charlie')
  await expect(charlie.getByText('Ce lien ne marche plus')).toBeVisible()

  // What one ticks shows on the screen of the other, and is still there after a reload
  await go(billie, 'Écran commun')
  await go(alix, 'Parent')
  await tick(alix, 'Sacha', 'Laver la voiture')
  await expect(flask(billie, 'Sacha', 'goBilles')).toHaveText('4')
  await expect(flask(billie, 'Lou', 'goBilles')).toHaveText('0')
  await billie.reload()
  await expect(flask(billie, 'Sacha', 'goBilles')).toHaveText('4')

  // Another family, kept apart
  await go(billie, 'Réglages')
  await go(billie, 'Nouvelle famille')
  await createFamily(billie, 'Chez Papi', ['Noé'])
  await go(billie, 'Écran commun')
  await expect(flask(billie, 'Noé', 'goBilles')).toHaveText('0')
  await billie.getByRole('combobox', { name: 'Famille' }).selectOption('La tribu')
  await expect(flask(billie, 'Sacha', 'goBilles')).toHaveText('4')

  // A notification opens the family it is about, not the last one
  await billie.getByRole('combobox', { name: 'Famille' }).selectOption('Chez Papi')
  await expect(flask(billie, 'Noé', 'goBilles')).toHaveText('0')
  await billie.goto(`/parent?famille=${link.split('/').at(-2)}`)
  await expect(billie).toHaveURL(/\/parent$/)
  await expect(billie.getByRole('button', { name: 'Sacha', exact: true })).toBeVisible()
  await expect(alix.getByText('Chez Papi')).toHaveCount(0)
})

test('the goal of the week counts right when two adults tick at the same time', async ({
  browser,
}) => {
  const alix = await parent(browser, 'alix', 'Ensemble', ['Sacha'])
  const billie = await join(browser, 'billie', await inviteLink(alix))
  await go(alix, 'Parent')

  const table = (page: Page) =>
    page.getByRole('button', { name: 'Mettre ou débarrasser la table' }).click()
  await Promise.all([table(alix), table(billie)])
  await Promise.all([table(alix), table(billie)])
  await table(alix)

  await go(alix, 'Écran commun')
  await expect(alix.getByRole('img', { name: '5 fois sur 5' })).toBeVisible()
  await expect(flask(alix, 'Sacha', 'goBilles')).toHaveText('3')
})

test('the phone of an adult is told what a child does on the tablet', async ({
  browser,
  baseURL,
}) => {
  const worker = await startWorker(baseURL!)
  const alix = await person(browser)
  const tablet = await person(browser)
  await Promise.all([bePhone(alix), worker.serve(alix), worker.serve(tablet)])
  await alix.goto('/')
  await signIn(alix, 'alix')
  await createFamily(alix, 'La maison', ['Lou'])

  // Alix said no before: the page says how to allow them, and sees it at once
  await alix.evaluate(() => localStorage.setItem('test:refused', 'true'))
  await go(alix, 'Réglages')
  await expect(alix.getByText('Cet appareil bloque les notifications')).toBeVisible()
  await alix.getByRole('link', { name: 'Comment faire ?' }).click()
  await expect(alix.getByText("à gauche de l'adresse, tout en haut")).toBeVisible()
  await alix.evaluate(() => {
    localStorage.removeItem('test:refused')
    localStorage.setItem('test:silent', 'true')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await alix.getByRole('button', { name: 'Activer sur cet appareil' }).click()
  await expect(alix.getByText("Le navigateur n'a pas donné l'autorisation")).toBeVisible()
  await expect(alix.getByText('Active Afficher les notifications, comme ici')).toBeVisible()
  await alix.evaluate(() => localStorage.removeItem('test:silent'))
  await alix.getByRole('button', { name: 'Activer sur cet appareil' }).click()
  await alix.getByRole('button', { name: "M'envoyer un essai" }).click()
  await expect(alix.getByText('Envoyé !')).toBeVisible()
  expect(worker.sent()).toBe(1)
  expect(worker.known()).toBe(1)
  await linkTablet(tablet, alix)

  await tablet.getByRole('button', { name: 'Ouvrir la page de Lou' }).click()
  await tablet.getByRole('button', { name: 'Vider le lave-vaisselle' }).click()
  await expect.poll(worker.sent).toBe(2)
  await go(alix, 'Parent')
  await tick(alix, 'Lou', 'Laver la voiture')
  await tablet.getByRole('button', { name: 'Demander : Choisir le film' }).click()
  await expect.poll(worker.sent).toBe(3)
  await tablet.getByRole('link', { name: "J'ai fini, on referme" }).click()
  await tablet.getByRole('button', { name: 'Un gros mot !' }).click()
  await tablet.getByRole('dialog').getByRole('button', { name: 'alix' }).click()
  await expect.poll(worker.sent).toBe(4)

  // Not for what alix does on this very phone
  await go(alix, 'Cagnotte')
  const asked = alix.waitForResponse('**/waiting')
  await alix.getByLabel("Qu'est-ce qu'on pourrait vendre ?").fill('Trottinette')
  await alix.getByRole('button', { name: 'Proposer' }).click()
  expect(await (await asked).json()).toEqual({ sent: 0 })

  // Whoever signs in next on this phone hears nothing of this family
  await go(alix, 'Réglages')
  await expect(alix.getByText('Cet appareil te prévient')).toBeVisible()
  await alix.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(alix.getByRole('button', { name: 'Se connecter avec Google' })).toBeVisible()
  expect(worker.known()).toBe(0)
  worker.stop()
})

test('a tablet without an account shows the family, reports and asks', async ({ browser }) => {
  const alix = await parent(browser, 'alix', 'La maison', ['Sacha', 'Lou'])
  await tick(alix, 'Lou', 'Laver la voiture')

  const tablet = await person(browser)
  await linkTablet(tablet, alix)

  // The tablet goes on by itself. Lou says something is done, and asks for a film
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('4')
  await tablet.getByRole('button', { name: 'Ouvrir la page de Lou' }).click()
  await tablet.getByRole('button', { name: 'Vider le lave-vaisselle' }).click()
  await tablet.getByRole('button', { name: /^Mettre ou débarrasser la table/ }).click()
  await tablet.getByRole('button', { name: /Encore \?/ }).click()
  await expect(tablet.getByText('2 fois : un parent va regarder')).toBeVisible()
  await tablet.getByRole('button', { name: 'Demander : Choisir le film' }).click()
  await expect(tablet.getByText('un parent va répondre')).toBeVisible()
  await expect(tablet.getByRole('link', { name: 'Banque' })).toHaveCount(0)

  await go(alix, 'Parent')
  await expect(alix.getByRole('heading', { name: '4 réponses à donner' })).toBeVisible()
  await alix.getByRole('button', { name: 'Oui à tout' }).click()
  await upToDate(alix)
  await expect(tablet.getByRole('img', { name: '2 fois sur 5' })).toBeVisible()
  await tablet.getByRole('link', { name: "J'ai fini, on referme" }).click()
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('3')

  // An adult swore: the tablet knows their names, and the pot waits for a yes
  await tablet.getByRole('button', { name: 'Un gros mot !' }).click()
  await tablet.getByRole('dialog').getByRole('button', { name: 'alix' }).click()
  await expect(tablet.getByText('Un parent va confirmer')).toBeVisible()
  await alix.getByRole('button', { name: /^Oui : alix/ }).click()
  await expect(tablet.getByText('La cagnotte de la famille : 0,50 €')).toBeVisible()

  // So did an aunt, who has no account: a yes gives her a flask of her own
  await tablet.getByRole('button', { name: 'Un gros mot !' }).click()
  await tablet.getByLabel("Quelqu'un d'autre ?").fill('Tata Julie')
  await tablet.getByRole('button', { name: 'Ajouter' }).click()
  await alix.getByRole('button', { name: /^Oui : Tata Julie/ }).click()
  await expect(tablet.getByText('La cagnotte de la famille : 1 €')).toBeVisible()
  await tablet.getByRole('button', { name: 'Un gros mot !' }).click()
  await expect(tablet.getByRole('button', { name: 'Tata Julie' })).toBeVisible()
  await tablet.getByRole('button', { name: 'Personne, fermer' }).click()

  // Trouble costs goBilles
  await alix.getByRole('button', { name: 'Lou', exact: true }).click()
  await alix.getByRole('button', { name: 'Bêtise' }).click()
  await alix
    .getByRole('group', { name: 'Combien enlever' })
    .getByRole('button', { name: '−1' })
    .click()
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('2')

  // A mistake is taken back, in the goal and in the flask
  await tick(alix, 'Lou', 'Laver la voiture')
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('6')
  await alix.getByRole('button', { name: 'Annuler', exact: true }).click()
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('2')
  const table = alix.getByRole('button', { name: /^Mettre ou débarrasser la table/ })
  await table.click()
  await expect(table).toContainText('3 sur 5')
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('3')
  await alix.getByRole('button', { name: 'Annuler', exact: true }).click()
  await expect(table).toContainText('2 sur 3')
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('2')
  await table.click()
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('3')
  await alix.getByRole('button', { name: '−1', exact: true }).click()
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('2')

  // By hand, three quick taps count three times
  const plus = alix.getByRole('button', { name: '+1', exact: true })
  await plus.click()
  await plus.click()
  await plus.click()
  await expect(flask(tablet, 'Lou', 'goBilles')).toHaveText('5')

  // Taken out, it shows nothing more
  await go(alix, 'Réglages')
  await alix.getByRole('button', { name: 'Retirer : Tablette' }).click()
  await expect(tablet.getByText('Scanne ce code')).toBeVisible()
})

test('pocket money falls on its day, once for two phones', async ({ browser }) => {
  const alix = await parent(browser, 'alix', 'La banque', ['Sacha'])
  const billie = await join(browser, 'billie', await inviteLink(alix))
  await go(alix, 'Banque')
  const form = alix.locator('form').nth(1)
  await form.getByLabel('Montant').fill('10')
  await form.getByLabel('Dont au coffre').fill('3')
  await form.getByLabel('Rythme').selectOption('week')
  // Of the browser, set in playwright.config.ts: around midnight, GitHub's machines are still the day before
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    timeZone: 'Europe/Paris',
  })
  await form.getByLabel('Le jour').selectOption(today)
  await form.getByLabel('Pour acheter quoi').fill('Un vélo')
  await form.getByLabel('Son prix').fill('250')
  await form.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(alix.getByText("C'est enregistré.")).toBeVisible()

  // Both open the app: one payment
  await Promise.all([go(alix, 'Écran commun'), go(billie, 'Écran commun')])
  await expect(flask(alix, 'Sacha', 'euros')).toHaveText('7')
  await expect(alix.getByText('3 € sur')).toBeVisible()
  await alix.waitForTimeout(500)
  await expect(flask(billie, 'Sacha', 'euros')).toHaveText('7')

  await go(alix, 'Banque')
  await expect(alix.getByText('Argent de poche', { exact: true })).toHaveCount(2)
  await alix.getByLabel('Quoi').first().selectOption('out')
  await alix.getByLabel('Combien').fill('2,50')
  await alix.getByRole('button', { name: 'Noter' }).click()
  await expect(alix.getByText('Sorti du coffre')).toBeVisible()
  await expect(flask(billie, 'Sacha', 'euros')).toHaveText('9')
})

test('a child proposes on the tablet, an adult sells, and both see the pot', async ({
  browser,
}) => {
  const alix = await parent(browser, 'alix', 'La brocante', ['Sacha', 'Lou'])
  const tablet = await person(browser)
  await tablet.goto('/appareil')
  await tablet.getByRole('button', { name: 'Préparer cet appareil' }).click()
  await alix.goto(await tablet.getByLabel('Ou ouvre cette adresse').inputValue())
  await alix.getByRole('button', { name: 'Relier' }).click()

  await tablet.getByRole('link', { name: 'La cagnotte de la famille' }).click()
  await tablet.getByRole('button', { name: 'Lou', exact: true }).click()
  await tablet.getByLabel("Qu'est-ce qu'on pourrait vendre ?").fill('Mes rollers')
  await tablet.getByRole('button', { name: 'Proposer' }).click()
  await expect(tablet.getByText('Proposé par Lou')).toBeVisible()

  await go(alix, 'Parent')
  await go(alix, '1 objet proposé à la vente')
  await alix.getByLabel('Vendu à').fill('25')
  await alix.getByRole('button', { name: 'Vendu : Mes rollers' }).click()
  await expect(alix.getByText('une idée de Lou')).toBeVisible()
  const pot = (page: Page) => page.locator('.flask strong')
  await expect(pot(tablet)).toHaveText('25')

  // Something else, then what they did with it
  const note = alix.locator('form', { hasText: 'Noter pour la cagnotte' })
  await note.getByLabel('Quoi').selectOption('spending')
  await note.getByLabel('Pour quoi').fill('Des glaces')
  await note.getByLabel('Combien').fill('100')
  await note.getByRole('button', { name: 'Noter' }).click()
  await expect(alix.getByText("Il n'y a pas assez dans la cagnotte.")).toBeVisible()
  await note.getByLabel('Combien').fill('10')
  await note.getByRole('button', { name: 'Noter' }).click()
  await expect(pot(tablet)).toHaveText('15')
  await expect(tablet.getByText('Des glaces')).toBeVisible()
})

test('anyone can try a made-up family, and nothing is kept nor sent', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith('http://localhost')) sent.push(request.url())
  })
  // What it is about can be read first, and again from inside
  await page.goto('/infos')
  await expect(page.getByRole('heading', { name: 'Comment ça marche ?' })).toBeVisible()
  await page.getByRole('link', { name: 'Essayer sans compte' }).click()
  await expect(page.getByRole('heading', { name: '3 réponses à donner' })).toBeVisible()
  await go(page, 'Réglages')
  await page.getByRole('link', { name: 'Comment ça marche ?' }).click()
  await expect(page.getByRole('heading', { name: 'Comment ça marche ?' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Essayer sans compte' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Retour' }).click()
  await expect(page.getByRole('heading', { name: 'Réglages' })).toBeVisible()
  await go(page, 'Parent')
  await page.getByRole('button', { name: 'Oui à tout' }).click()
  await tick(page, 'Lou', 'Laver la voiture')
  await go(page, 'Écran commun')
  await expect(flask(page, 'Lou', 'goBilles')).toHaveText('17')
  expect(sent).toEqual([])
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  // Down the bank, one still knows whose money it is; another page opens at its top
  await page.setViewportSize({ width: 412, height: 839 })
  await go(page, 'Banque')
  await page.getByRole('heading', { name: 'Historique' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('group', { name: 'Enfant' })).toBeInViewport()
  await go(page, 'Catalogue')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  // Opened again, it starts from the beginning
  await page.goto('/essai')
  await expect(page.getByRole('heading', { name: '3 réponses à donner' })).toBeVisible()
})

test('a family and an account can be erased', async ({ browser, baseURL }) => {
  const alix = await parent(browser, 'alix', 'Pour finir', ['Sacha', 'Lou'])
  await tick(alix, 'Sacha', 'Laver la voiture')
  const billie = await join(browser, 'billie', await inviteLink(alix))

  // One child
  alix.once('dialog', (dialog) => dialog.accept())
  await alix
    .getByRole('group', { name: 'Enfant 1' })
    .getByRole('button', { name: 'Retirer' })
    .click()
  await alix.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(alix.getByText("C'est enregistré.")).toBeVisible()
  await go(billie, 'Écran commun')
  await expect(billie.getByRole('region', { name: 'Lou' })).toBeVisible()
  await expect(billie.getByRole('region', { name: 'Sacha' })).toHaveCount(0)

  // The whole family, for everyone
  alix.once('dialog', (dialog) => dialog.accept('Pour finir'))
  await alix.getByRole('button', { name: 'Effacer cette famille' }).click()
  await expect(alix.getByRole('heading', { name: 'Nouvelle famille' })).toBeVisible()
  await billie.reload()
  await expect(billie.getByRole('heading', { name: 'Nouvelle famille' })).toBeVisible()

  // The account, with the family where nobody else is and the phone that gets the notifications
  await createFamily(alix, 'Toute seule', ['Noé'])
  const worker = await startWorker(baseURL!)
  await Promise.all([bePhone(alix), worker.serve(alix)])
  await alix.goto('/reglages')
  await alix.getByRole('button', { name: 'Activer sur cet appareil' }).click()
  await expect(alix.getByText('Cet appareil te prévient')).toBeVisible()
  expect(worker.known()).toBe(1)
  alix.once('dialog', (dialog) => dialog.accept())
  await alix.getByRole('button', { name: 'Supprimer mon compte' }).click()
  await expect(alix.getByRole('button', { name: 'Se connecter avec Google' })).toBeVisible()
  expect(worker.known()).toBe(0)
  worker.stop()
  await alix.reload()
  await expect(alix.getByRole('button', { name: 'Se connecter avec Google' })).toBeVisible()
})
