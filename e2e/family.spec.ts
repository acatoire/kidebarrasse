import { expect, test, type Browser, type Page } from '@playwright/test'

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
  await expect(page.getByRole('heading', { name: 'Tout est à jour' })).toBeVisible()
}

async function tick(page: Page, child: string, chore: string) {
  await page.getByRole('button', { name: child, exact: true }).click()
  await page.getByRole('button', { name: chore, exact: true }).click()
  await expect(page.getByText(`${chore} : noté pour ${child}.`)).toBeVisible()
}

const goBilles = (page: Page, child: string) =>
  page.getByRole('region', { name: child }).locator('.flask strong').first()

test('two adults share a family, and one of them has a second one', async ({ browser }) => {
  const alix = await person(browser)
  await alix.goto('/')
  await signIn(alix, 'alix')
  await createFamily(alix, 'La tribu', ['Sacha', 'Lou'])

  // The invite works once
  await alix.getByRole('link', { name: 'Inviter' }).click()
  await alix.getByRole('button', { name: 'Créer un lien' }).click()
  const link = await alix.getByLabel('Le lien à envoyer').inputValue()

  const billie = await person(browser)
  await billie.goto(link)
  await signIn(billie, 'billie')
  await expect(billie.getByRole('heading', { name: 'La tribu' })).toBeVisible()
  await billie.getByRole('button', { name: 'Rejoindre' }).click()
  await expect(billie.getByRole('heading', { name: 'Tout est à jour' })).toBeVisible()

  const charlie = await person(browser)
  await charlie.goto(link)
  await signIn(charlie, 'charlie')
  await expect(charlie.getByText('Ce lien ne marche plus')).toBeVisible()

  // What one ticks shows on the screen of the other, and is still there after a reload
  await billie.getByRole('link', { name: 'Écran commun' }).click()
  await alix.getByRole('link', { name: 'Parent' }).click()
  await tick(alix, 'Sacha', 'Laver la voiture')
  await expect(goBilles(billie, 'Sacha')).toHaveText('15')
  await expect(goBilles(billie, 'Lou')).toHaveText('0')
  await billie.reload()
  await expect(goBilles(billie, 'Sacha')).toHaveText('15')

  // Another family, kept apart
  await billie.getByRole('link', { name: 'Nouvelle famille' }).click()
  await createFamily(billie, 'Chez Papi', ['Noé'])
  await billie.getByRole('link', { name: 'Écran commun' }).click()
  await expect(goBilles(billie, 'Noé')).toHaveText('0')
  await billie.getByLabel('Famille', { exact: true }).last().selectOption('La tribu')
  await expect(goBilles(billie, 'Sacha')).toHaveText('15')
  await expect(alix.getByText('Chez Papi')).toHaveCount(0)
})

test('the goal of the week counts right when two adults tick at the same time', async ({
  browser,
}) => {
  const alix = await person(browser)
  await alix.goto('/')
  await signIn(alix, 'dominique')
  await createFamily(alix, 'Ensemble', ['Sacha'])
  await alix.getByRole('link', { name: 'Inviter' }).click()
  await alix.getByRole('button', { name: 'Créer un lien' }).click()
  const link = await alix.getByLabel('Le lien à envoyer').inputValue()
  const billie = await person(browser)
  await billie.goto(link)
  await signIn(billie, 'eden')
  await billie.getByRole('button', { name: 'Rejoindre' }).click()
  await expect(billie.getByRole('heading', { name: 'Tout est à jour' })).toBeVisible()
  await alix.getByRole('link', { name: 'Parent' }).click()

  const table = (page: Page) => page.getByRole('button', { name: 'Mettre la table' }).click()
  await Promise.all([table(alix), table(billie)])
  await Promise.all([table(alix), table(billie)])
  await table(alix)

  await alix.getByRole('link', { name: 'Écran commun' }).click()
  await expect(alix.getByRole('img', { name: '5 fois sur 5' })).toBeVisible()
  await expect(goBilles(alix, 'Sacha')).toHaveText('10')
})
