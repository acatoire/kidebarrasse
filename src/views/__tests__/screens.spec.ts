import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import { h, Suspense, type Component } from 'vue'

// Each test gets a new family: it lives as long as the module
beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
  // Not in jsdom
  vi.stubGlobal('scrollTo', () => {})
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

async function start() {
  const session = await import('@/session')
  await session.startDemo()
  const { default: router } = await import('@/router')
  /** Every page waits for the family before it shows anything. */
  async function show(view: Promise<{ default: Component }>, props = {}) {
    const { default: page } = await view
    const screen = mount(
      { render: () => h(Suspense, null, { default: () => h(page, props) }) },
      { global: { plugins: [router] } },
    )
    await flushPromises()
    const button = (text: string) => {
      const found = screen.findAll('button').find((one) => one.text().startsWith(text))
      if (!found) throw new Error(`No button: ${text}`)
      return found
    }
    return {
      screen,
      button,
      tap: async (text: string) => {
        await button(text).trigger('click')
        await flushPromises()
      },
    }
  }
  return { session, router, show }
}

type Show = Awaited<ReturnType<typeof start>>['show']
async function dashboard(show: Show) {
  const { screen } = await show(import('../DashboardView.vue'))
  return {
    screen,
    goBilles: (name: string) =>
      Number(screen.get(`section[aria-label="${name}"] .flask strong`).text()),
  }
}

it('credits an extra on the shared screen as soon as a parent says yes', async () => {
  const { show } = await start()
  const { goBilles } = await dashboard(show)
  const { screen } = await show(import('../ParentView.vue'))
  expect(goBilles('Sacha')).toBe(34)
  await screen.get('[aria-label^="Oui : Sacha"]').trigger('click')
  await flushPromises()
  expect(goBilles('Sacha')).toBe(35)
  expect(screen.get('h1').text()).toBe('2 réponses à donner')
})

it('gives back what was set aside when a parent says no', async () => {
  const { show } = await start()
  const { goBilles } = await dashboard(show)
  const { screen } = await show(import('../ParentView.vue'))
  expect(goBilles('Noé')).toBe(21)
  await screen.get('[aria-label^="Non : Noé"]').trigger('click')
  await flushPromises()
  expect(goBilles('Noé')).toBe(25)
})

it('answers everything at once', async () => {
  const { show } = await start()
  const { screen, tap } = await show(import('../ParentView.vue'))
  await tap('Oui à tout')
  expect(screen.get('h1').text()).toBe('Tout est à jour')
})

it('ticks a chore in two taps, and the fifth time gives the full bonus', async () => {
  const { show } = await start()
  const { goBilles } = await dashboard(show)
  const { screen, tap } = await show(import('../ParentView.vue'))
  await tap('Sacha')
  await tap('Mettre ou débarrasser la table')
  expect(goBilles('Sacha')).toBe(36)
  expect(screen.get('.said span').text()).toBe('Mettre ou débarrasser la table : noté pour Sacha.')
})

it('undoes a chore noted by mistake, with what it earned', async () => {
  const { show } = await start()
  const { goBilles } = await dashboard(show)
  const { screen, tap } = await show(import('../ParentView.vue'))
  const worth = () => screen.get('.chores button small').text()
  expect(worth()).toBe('4 sur 5 → +2')
  await tap('Mettre ou débarrasser la table')
  expect(goBilles('Sacha')).toBe(36)
  await tap('Annuler')
  expect(goBilles('Sacha')).toBe(34)
  expect(worth()).toBe('4 sur 5 → +2')
  expect(screen.get('.said').text()).toBe('Mettre ou débarrasser la table : annulé pour Sacha.')
  // Done again, for good
  await tap('Mettre ou débarrasser la table')
  expect(goBilles('Sacha')).toBe(36)

  // Later in the day, from the list
  await tap('Laver la voiture')
  await tap('Faire son lit')
  expect(goBilles('Sacha')).toBe(40)
  expect(screen.get('summary').text()).toBe("Noté aujourd'hui pour Sacha : 3")
  await screen.get('[aria-label="Annuler : Laver la voiture"]').trigger('click')
  await flushPromises()
  expect(goBilles('Sacha')).toBe(36)
  expect(screen.get('summary').text()).toBe("Noté aujourd'hui pour Sacha : 2")
})

it('offers only the chores of the child', async () => {
  const { show } = await start()
  const { screen, tap } = await show(import('../ParentView.vue'))
  expect(screen.get('.chores').text()).not.toContain('Arroser les plantes')
  await tap('Noé')
  expect(screen.get('.chores').text()).toContain('Arroser les plantes')
})

it('opens the page of a child with their code only', async () => {
  const { session, show } = await start()
  const { screen } = await dashboard(show)
  await screen.get('[aria-label="Ouvrir la page de Sacha"]').trigger('click')
  const type = async (digits: string) => {
    for (const digit of digits) {
      await screen
        .findAll('.keys button')
        .find((key) => key.text() === digit)!
        .trigger('click')
    }
  }
  await type('999')
  expect(screen.get('dialog[aria-label^="Salut"]').text()).toContain("Ce n'est pas ça")
  expect(session.unlockedChild.value).toBeNull()
  await type('123')
  expect(session.unlockedChild.value).toBe('sacha')
})

it('lets a child report, ask, and change their mind', async () => {
  const { session, show } = await start()
  const { goBilles } = await dashboard(show)
  session.unlock({ id: 'sacha', firstName: 'Sacha', animal: 'octopus', code: '' }, '')
  const { screen, button, tap } = await show(import('../ChildView.vue'), { childId: 'sacha' })
  await tap('Faire son lit')
  expect(button('Faire son lit').attributes('aria-pressed')).toBe('true')
  await screen.get('[aria-label="Demander : 1 h de console"]').trigger('click')
  await flushPromises()
  expect(goBilles('Sacha')).toBe(30)
  // 40 goBilles, and 30 are left
  expect(screen.text()).toContain('encore 10 à gagner')
  await screen.get('[aria-label="Annuler : 1 h de console"]').trigger('click')
  await tap('Faire son lit')
  expect(goBilles('Sacha')).toBe(34)
  expect(button('Faire son lit').attributes('aria-pressed')).toBe('false')
})

it('tells a child what each goal gives, and how far it is', async () => {
  const { session, show } = await start()
  session.unlock({ id: 'sacha', firstName: 'Sacha', animal: 'octopus', code: '' }, '')
  const { button } = await show(import('../ChildView.vue'), { childId: 'sacha' })
  const table = () => button('Mettre ou débarrasser la table')
  expect(table().get('small').text()).toBe('Encore 1 fois : 3 goBilles')
  // The second bonus takes the place of the first: it adds the difference
  expect(table().get('[role="img"]').text()).toBe('+1+2')

  const { tap } = await show(import('../ParentView.vue'))
  await tap('Mettre ou débarrasser la table')
  expect(table().get('small').text()).toBe('Bravo ! 3 goBilles de gagnées')
})

it('lets a child say twice in a day what is done twice a day, and take one back', async () => {
  const { session, show } = await start()
  session.unlock({ id: 'sacha', firstName: 'Sacha', animal: 'octopus', code: '' }, '')
  const { screen, button, tap } = await show(import('../ChildView.vue'), { childId: 'sacha' })
  const table = 'Mettre ou débarrasser la table'
  await tap(table)
  expect(button(table).text()).toContain('Encore ?')
  await tap(table)
  expect(button(table).text()).toContain('2 fois : un parent va regarder')
  expect(button(table).attributes('disabled')).toBeDefined()

  // Four times already: each answer says which one it is
  const { screen: parent } = await show(import('../ParentView.vue'))
  const waiting = parent.findAll('li p').filter((line) => line.text().startsWith('Sacha'))
  const notes = waiting.map((line) => line.get('small').text())
  expect(notes).toEqual(expect.arrayContaining(['5e fois sur 5', '6e fois sur 5']))

  await screen.get(`[aria-label="Annuler : ${table}"]`).trigger('click')
  await flushPromises()
  expect(button(table).attributes('disabled')).toBeUndefined()
  expect(button(table).text()).toContain('Encore ?')
})

it('takes up to five wishes, from the catalogue too', async () => {
  const { show } = await start()
  const { screen, button, tap } = await show(import('../BankView.vue'))
  const wishes = () =>
    screen
      .findAll('[aria-label^="Envie "]')
      .map((one) => one.findAll('input').map((input) => input.element.value))
  expect(wishes()).toEqual([
    ['Une BD', '12'],
    ['Casque', '30'],
    ['Maquette', '45'],
    // One empty line at a time
    ['', ''],
  ])
  await tap('Manga')
  await tap('Trottinette')
  expect(wishes()).toHaveLength(5)
  expect(button('Petit Lego').attributes('disabled')).toBeDefined()
  await screen.get('[aria-label="Vider : Casque"]').trigger('click')
  await tap('Petit Lego')
  expect(wishes()[1]).toEqual(['Petit Lego', '15'])
  // Taken: it is no longer among the ideas
  expect(screen.findAll('.chips').at(-1)!.text()).not.toContain('Petit Lego')
  await screen.findAll('form')[1]!.trigger('submit')
  await flushPromises()
  // All are drawn next to the flask
  const { screen: shared } = await dashboard(show)
  const text = shared.get('section[aria-label="Sacha"]').text()
  for (const name of ['Une BD', 'Petit Lego', 'Maquette', 'Manga', 'Trottinette']) {
    expect(text).toContain(name)
  }
})

it('draws the rewards an adult chose next to the marbles of a child, or picks three', async () => {
  const { show } = await start()
  const { screen: shared } = await dashboard(show)
  const drawn = (name: string) => {
    const [marbles] = shared.findAll(`section[aria-label="${name}"] .flask`)
    return marbles!.findAll('li').map((one) => one.text())
  }
  const alone = ["30 min d'écran2", 'Aller chez un copain8', 'Soirée pyjama40']
  expect(drawn('Sacha')).toEqual(alone)

  const { screen, button, tap } = await show(import('../BankView.vue'))
  expect(screen.text()).toContain("Trois, choisies par l'appli")
  for (const name of ['Choisir le film', 'Aller chez un copain']) await tap(name)
  expect(button('Choisir le film').attributes('aria-pressed')).toBe('true')
  expect(screen.text()).toContain('Choisies : 2 sur 5')
  const save = async () => {
    await screen.findAll('form')[1]!.trigger('submit')
    await flushPromises()
  }
  await save()
  expect(drawn('Sacha').sort()).toEqual(['Aller chez un copain8', 'Choisir le film2'])
  // Each child has their own
  expect(drawn('Lou')).toEqual(alone)

  for (const name of ['30 min', '1 h de', 'Soirée pyjama']) await tap(name)
  expect(button('Choisir le dîner').attributes('disabled')).toBeDefined()
  for (const one of screen.findAll('.chips [aria-pressed="true"]')) await one.trigger('click')
  await save()
  expect(drawn('Sacha')).toEqual(alone)
})

it('keeps a lent phone to the screens of the children, until its code', async () => {
  const { session, router } = await start()
  await router.push('/parent')
  session.lend('4321')
  await router.push('/banque')
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('dashboard'))
  expect(session.takeBack('0000')).toBe(false)
  expect(session.takeBack('4321')).toBe(true)
  await router.push('/banque')
  expect(router.currentRoute.value.name).toBe('bank')
})

it('notes a gift, and says no to more than there is', async () => {
  const { show } = await start()
  const { screen } = await show(import('../BankView.vue'))
  const form = screen.findAll('form')[0]!
  const amount = () => screen.findAll('dd')[1]!.text()
  await form.get('input[inputmode="decimal"]').setValue('12,50')
  await form.trigger('submit')
  await flushPromises()
  expect(amount()).toContain('36,50')
  expect(screen.get('li').text()).toContain('Cadeau')
  await form.get('select').setValue('purchase')
  await form.get('input[inputmode="decimal"]').setValue('5000')
  await form.trigger('submit')
  await flushPromises()
  expect(screen.get('[role="status"]').text()).toBe("Il n'y a pas assez pour ça.")
  expect(amount()).toContain('36,50')
})

it('puts what is sold in the family pot, and shows it on the shared screen', async () => {
  const { show } = await start()
  const { screen: shared } = await dashboard(show)
  const { screen } = await show(import('../PotView.vue'))
  const words = (text: string) => text.replace(/\s+/g, ' ')
  expect(words(shared.get('.pot').text())).toContain('87 € Encore 43 € pour : Karting')
  await screen.get('[aria-labelledby="proposed"] form input').setValue('20')
  await screen.get('[aria-labelledby="proposed"] form').trigger('submit')
  await flushPromises()
  expect(words(shared.get('.pot').text())).toContain('107 € Encore 23 € pour : Karting')
  const latest = words(screen.get('[aria-labelledby="settled"] li').text())
  expect(latest).toContain('une idée de Lou')
  expect(latest).toContain('+20 €')
  expect(screen.find('[aria-labelledby="proposed"]').exists()).toBe(false)
})

it('puts 50 cents in the pot when an adult swore, once an adult confirms', async () => {
  const { show } = await start()
  const { screen: shared, tap } = await show(import('../DashboardView.vue'))
  const pot = () => shared.get('.pot strong').text()
  expect(pot().replace(/\s/g, ' ')).toBe('La cagnotte de la famille : 87 €')
  await tap('#@!')
  expect(shared.get('dialog').attributes('open')).toBeDefined()
  await tap('Alix')
  expect(shared.get('.swear [aria-live]').text()).toBe(
    "Alix : c'est noté ! Un parent va confirmer.",
  )
  expect(pot().replace(/\s/g, ' ')).toContain('87 €')
  expect(shared.get('.waiting b').text()).toBe('4')

  const { screen: parent } = await show(import('../ParentView.vue'))
  await parent.get('[aria-label="Oui : Alix, Gros mot"]').trigger('click')
  await flushPromises()
  expect(pot().replace(/\s/g, ' ')).toContain('87,50 €')
  const { screen } = await show(import('../PotView.vue'))
  expect(screen.text()).toContain('Gros mot : Alix')
  const flasks = () =>
    screen
      .findAll('[aria-labelledby="swears"] li')
      .map((one) => [one.get('strong').text(), one.findAll('i').length])
  expect(flasks()).toEqual([
    ['Camille', 0],
    ['Alix', 1],
    ['Tata Julie', 0],
  ])

  // A "no" costs nothing
  await tap('#@!')
  await tap('Camille')
  await parent.get('[aria-label="Non : Camille, Gros mot"]').trigger('click')
  await flushPromises()
  expect(pot().replace(/\s/g, ' ')).toContain('87,50 €')
})

it('gives a swear flask to someone new, once an adult confirms', async () => {
  const { show } = await start()
  const { screen: shared, tap } = await show(import('../DashboardView.vue'))
  const type = async (name: string) => {
    await tap('#@!')
    await shared.get('dialog form input').setValue(name)
    await shared.get('dialog form').trigger('submit')
    await flushPromises()
  }
  const said = () => shared.get('.swear [aria-live]').text()
  await type(' Tonton Marc ')
  expect(said()).toBe("Tonton Marc : c'est noté ! Un parent va créer sa fiole.")
  // Someone known, whatever the capitals
  await type('tata julie')
  expect(said()).toBe("Tata Julie : c'est noté ! Un parent va confirmer.")

  const { screen: pot } = await show(import('../PotView.vue'))
  const flasks = () => pot.findAll('[aria-labelledby="swears"] li strong').map((one) => one.text())
  expect(flasks()).toEqual(['Camille', 'Alix', 'Tata Julie'])
  const { screen: parent } = await show(import('../ParentView.vue'))
  expect(parent.text()).toContain('et une nouvelle fiole')
  for (const name of ['Tonton Marc', 'Tata Julie']) {
    await parent.get(`[aria-label="Oui : ${name}, Gros mot"]`).trigger('click')
    await flushPromises()
  }
  expect(flasks()).toEqual(['Camille', 'Alix', 'Tata Julie', 'Tonton Marc'])
  expect(pot.text()).toContain('Gros mot : Tonton Marc')

  // Taken away, and only from those who are not adults of the family
  vi.stubGlobal('confirm', () => true)
  expect(pot.findAll('[aria-label^="Retirer la fiole"]')).toHaveLength(2)
  await pot.get('[aria-label="Retirer la fiole : Tata Julie"]').trigger('click')
  await flushPromises()
  expect(flasks()).toEqual(['Camille', 'Alix', 'Tonton Marc'])
  expect(shared.get('.pot strong').text()).toContain('88')
})

it('says on each button what the chore is worth', async () => {
  const { show } = await start()
  const { screen, tap } = await show(import('../ParentView.vue'))
  const worth = () =>
    Object.fromEntries(
      screen.findAll('.chores button').map((one) => {
        const value = one.get('small').text()
        return [one.text().slice(0, -value.length).trim(), value]
      }),
    )
  expect(worth()).toMatchObject({
    // The small bonus is there already: the full one adds the rest
    'Mettre ou débarrasser la table': '4 sur 5 → +2',
    'Faire son lit': '3 sur 5 → +1',
    'Laver la voiture': '+4',
  })
  await tap('Mettre ou débarrasser la table')
  expect(worth()['Mettre ou débarrasser la table']).toBe('objectif atteint')
  await tap('Noé')
  expect(worth()).toMatchObject({ 'Faire son lit': '1 sur 3 → +1' })
})

it('adds or takes one goBille by hand, as fast as one taps', async () => {
  const { show } = await start()
  const { goBilles } = await dashboard(show)
  const { screen, button, tap } = await show(import('../ParentView.vue'))
  const total = () => screen.get('.byhand strong').text()
  expect(total()).toBe('34')
  for (let i = 0; i < 3; i++) void button('+1').trigger('click')
  await flushPromises()
  expect(total()).toBe('37')
  expect(goBilles('Sacha')).toBe(37)
  await tap('−1')
  expect(goBilles('Sacha')).toBe(36)
  expect(screen.text()).toContain('−1 goBilles pour Sacha.')

  // Never below zero
  await tap('Lou')
  for (let i = 0; i < 13; i++) await tap('−1')
  expect(total()).toBe('0')
  expect(button('−1').attributes('disabled')).toBeDefined()
  const { screen: bank } = await show(import('../BankView.vue'))
  expect(bank.text()).toContain('À la main')
})

it('takes goBilles away when it goes wrong, never more than what is free', async () => {
  const { show } = await start()
  const { goBilles } = await dashboard(show)
  const { screen, button, tap } = await show(import('../ParentView.vue'))
  const said = () => screen.get('.said').text()
  expect(screen.find('.amounts').exists()).toBe(false)
  await tap('Crise')
  await tap('−3')
  expect(goBilles('Sacha')).toBe(31)
  expect(said()).toBe('Crise : −3 goBilles pour Sacha.')
  expect(screen.find('.amounts').exists()).toBe(false)

  await tap('Lou')
  for (let i = 0; i < 2; i++) {
    await tap('Bêtise')
    await tap('−5')
  }
  expect(goBilles('Lou')).toBe(3)
  await tap('Mauvaise note')
  expect(button('−5').attributes('disabled')).toBeDefined()
  expect(button('−3').attributes('disabled')).toBeUndefined()
  expect(screen.text()).toContain("Lou n'a que 3 goBilles de libre.")

  const { screen: bank, tap: choose } = await show(import('../BankView.vue'))
  await choose('Lou')
  expect(bank.text()).toContain('Bêtise')
})

it('lets a child propose something to sell, and leaves the amounts to adults', async () => {
  const { session, show } = await start()
  session.lend('4321')
  const { screen, tap } = await show(import('../PotView.vue'))
  await tap('Noé')
  const form = screen.findAll('form').find((one) => one.text().includes('plus besoin'))!
  await form.get('input').setValue('Ma guitare')
  await form.trigger('submit')
  await flushPromises()
  const list = screen.get('[aria-labelledby="proposed"]')
  expect(list.text()).toContain('Proposé par Noé')
  expect(list.find('form').exists()).toBe(false)
  expect(screen.text()).not.toContain('Noter pour la cagnotte')
})

it('adds a line of the base catalogue, and takes one out', async () => {
  const { show } = await start()
  const { screen } = await show(import('../CatalogueView.vue'))
  await screen
    .get('[aria-label="Ajouter : Piscine"], [aria-label="Ajouter : Aller à la piscine"]')
    .trigger('click')
  await flushPromises()
  await screen.get('[aria-label="Retirer : Soirée pyjama"]').trigger('click')
  await flushPromises()
  const { screen: child } = await dashboard(show)
  expect(child.text()).toContain('Aller à la piscine')
  expect(child.text()).not.toContain('Soirée pyjama')
})

it('keeps the goals that are too high folded, at the bottom of the catalogue', async () => {
  const { show } = await start()
  const { screen } = await show(import('../CatalogueView.vue'))
  const last = screen.findAll('section').at(-1)!
  expect(last.get('details').attributes('open')).toBeUndefined()
  expect(last.get('summary').text()).toBe('1 objectif trop haut pour la semaine')
  expect(last.text()).toContain('Mettre ou débarrasser la table : il faudrait 15 occasions')
})

it('compares the prices, changes one and adds an idea', async () => {
  const { show } = await start()
  const { screen, tap } = await show(import('../PricesView.vue'))
  const names = () => screen.findAll('li .bar').map((line) => line.text())
  const line = (name: string) => screen.get(`li [aria-label^="${name} : "]`)
  // Ideas included, the cheapest first
  expect(names()).toHaveLength(40)
  expect(names().at(-1)).toBe("Aller au parc d'attractions")

  await line('Soirée pyjama').trigger('click')
  expect(line("Aller au zoo ou à l'aquarium").text()).toContain('+40')
  expect(line('Choisir le film').text()).toContain('−38')
  expect(screen.text()).toContain("Environ 1 mois d'objectifs")
  await screen.get('[aria-label="Prix"]').setValue('200')
  expect(names().at(-1)).toBe('Soirée pyjama')
  expect(screen.text()).toContain("Environ 5 mois d'objectifs")
  await screen.get('[aria-label="Prix"]').setValue('50')
  await tap('Enregistrer')

  await line('Camper dans le salon').trigger('click')
  await tap('Ajouter')
  await screen.get('input[type="checkbox"]').setValue(false)
  expect(names()).toHaveLength(7)
  expect(names()).toContain('Camper dans le salon')
  expect(line('Soirée pyjama').attributes('aria-label')).toBe('Soirée pyjama : 50')
})

it('compares and changes both bonuses of a goal, the full one always above', async () => {
  const { show } = await start()
  const { screen, tap } = await show(import('../PricesView.vue'))
  await tap('Au quotidien')
  const line = (name: string) => screen.get(`li [aria-label^="${name} : "]`)
  const numbers = (name: string) =>
    line(name)
      .findAll('small, strong')
      .map((one) => one.text())
  expect(numbers('Mettre ou débarrasser la table')).toEqual(['', '1', '', '3'])
  await line('Mettre ou débarrasser la table').trigger('click')
  expect(numbers('Cuisiner seul')).toEqual(['+1', '2', '+1', '4'])
  // A small one has the full bonus only
  expect(numbers('Arroser les plantes')).toEqual(['', '', '−2', '1'])

  const small = screen.get<HTMLInputElement>('[aria-label="Petit bonus"]')
  const full = screen.get<HTMLInputElement>('[aria-label="Grand bonus"]')
  await small.setValue('20')
  expect(small.element.value).toBe('2')
  await full.setValue('1')
  expect(full.element.value).toBe('3')
  await full.setValue('12')
  await tap('Enregistrer')
  expect(line('Mettre ou débarrasser la table').attributes('aria-label')).toBe(
    'Mettre ou débarrasser la table : petit bonus 2, grand bonus 12',
  )
  const { screen: catalogue } = await show(import('../CatalogueView.vue'))
  expect(catalogue.text()).toContain('3 fois : +2, 5 fois : +12')
})

it('balances what a month of goals earns', async () => {
  const { show } = await start()
  const { screen, tap } = await show(import('../PricesView.vue'))
  await tap('Au quotidien')
  const month = () => screen.findAll('.child').map((one) => one.text())
  // The plants are for Noé only
  expect(month()).toEqual(['Sacha20il manque 20', 'Lou20il manque 20', 'Noé24il manque 16'])

  await tap('Équilibrer à 40')
  expect(month()[2]).toBe('Noé24 → 40pile !')
  const numbers = (name: string) =>
    screen
      .get(`li [aria-label^="${name}"]`)
      .findAll('small, strong')
      .map((one) => one.text())
  expect(numbers('Mettre ou débarrasser la table')).toEqual(['+1', '2', '+2', '5'])
  // The extras follow
  await tap('En plus')
  expect(numbers('Laver la voiture')).toEqual(['+3', '7'])
  await tap('Annuler')
  expect(numbers('Laver la voiture')).toEqual(['', '4'])

  await tap('Au quotidien')
  const target = screen.get<HTMLInputElement>('[aria-label="À viser par mois"]')
  // Whole goBilles, four weeks a month
  await target.setValue('61')
  await flushPromises()
  expect(target.element.value).toBe('60')
  await tap('Équilibrer à 60')
  await tap('Enregistrer')
  expect(month()[2]).toBe('Noé60pile !')
  expect(screen.findAll('button').map((one) => one.text())).not.toContain('Équilibrer à 60')

  // An idea shows what it would add
  await screen.get('li [aria-label^="Ranger sa chambre"]').trigger('click')
  expect(month()[2]).toBe('Noé60 → 688 de trop')
})

it('starts the simulator from the chest of the child, like their page', async () => {
  const { session, show } = await start()
  session.unlock({ id: 'lou', firstName: 'Lou', animal: 'whale', code: '' }, '')
  const { screen: page } = await show(import('../ChildView.vue'), { childId: 'lou' })
  expect(page.get('.chest').text()).toContain('21 mois')
  const { screen, tap } = await show(import('../SimulatorView.vue'), { childId: 'lou' })
  const words = () => screen.text().replace(/\s+/g, ' ')
  expect(words()).toContain("Je l'ai dans 21 mois.")
  expect(words()).toContain('en plus de mes 320 €')
  // One borrows what is missing only
  expect(words()).toContain("J'emprunte 180 €")
  await screen.findAll('input[type="range"]')[1]!.setValue('500')
  expect(words()).toContain("Je l'ai déjà !")
  await tap('Mon coffre')
  expect(words()).toContain("Je l'ai dans 21 mois.")
})

it('says so when a loan never ends', async () => {
  const { show } = await start()
  const { screen, tap } = await show(import('../SimulatorView.vue'), { childId: 'lou' })
  await tap('Un casque')
  expect(screen.text()).toContain('Attendre prend 6 mois.')
  expect(screen.text().replace(/\s/g, ' ')).toContain('Ne pas attendre coûte 2,28 €')
  await tap('Un taux de fou')
  expect(screen.text()).toContain("C'est un tourbillon")
})
