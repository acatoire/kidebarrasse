/** Where a family keeps what waits for an adult, as in firestore.rules. */
export const PARTS = ['reports', 'requests', 'pot'] as const
export type Part = (typeof PARTS)[number]

export interface Family {
  currency: string
  children: { id: string; firstName: string }[]
}

/** What a child said, asked for or proposed. Each part has some of this. */
export interface Item {
  childId: string | null
  status: string
  choreId?: string
  name?: string
  price?: number
  kind?: string
  adultId?: string
  guest?: string
}

export interface Message {
  title: string
  body: string
  /** The same in one line, for when several wait together. */
  line: string
  /** The child waits for the answer: worth a sound, even when something else waits already. */
  urgent: boolean
}

/** What to tell the adults, or nothing when it no longer waits for them. */
export function messageOf(
  part: Part,
  { childId, status, name = '', price, kind, adultId, guest }: Item,
  {
    family,
    chore,
    adults,
  }: { family: Family; chore?: string; adults: { id: string; firstName: string }[] },
): Message | undefined {
  if (status !== (part === 'pot' ? 'proposed' : 'waiting')) return
  const child = family.children.find(({ id }) => id === childId)?.firstName
  const message = (title: string, body: string, line: string, urgent = false) => ({
    title,
    body,
    line,
    urgent,
  })

  if (part === 'reports') {
    if (!child || !chore) return
    return message(`${child} a fini une tâche`, chore, `${child} : ${chore}`)
  }
  if (part === 'requests') {
    if (!child) return
    const body = `${name}, pour ${price} ${family.currency}`
    return message(`${child} demande une récompense`, body, `${child} demande : ${name}`, true)
  }
  if (kind === 'swear') {
    const who = guest ?? adults.find(({ id }) => id === adultId)?.firstName
    if (!who) return
    return message('Un gros mot !', `${who}, à confirmer`, `Gros mot : ${who}`)
  }
  if (kind === 'sale') {
    const title = child ? `${child} propose un objet à vendre` : 'Un objet à vendre'
    return message(title, name, `À vendre : ${name}`)
  }
}
