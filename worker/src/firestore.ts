/** What Firestore's REST API gives for a value, for the kinds this Worker reads. */
interface Value {
  stringValue?: string
  booleanValue?: boolean
  integerValue?: string
  timestampValue?: string
  mapValue?: { fields?: Record<string, Value> }
  arrayValue?: { values?: Value[] }
}

interface Document {
  /** Its whole path, which ends with its id. */
  name: string
  fields?: Record<string, Value>
  updateTime: string
}

export interface Snapshot<T> {
  id: string
  data: T
  updatedAt: Date
}

function toPlain(value: Value): unknown {
  if (value.mapValue) return toRecord(value.mapValue.fields)
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(toPlain)
  if (value.integerValue !== undefined) return Number(value.integerValue)
  return value.stringValue ?? value.booleanValue ?? value.timestampValue ?? null
}

const toRecord = (fields: Record<string, Value> = {}) =>
  Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, toPlain(value)]))

/** firestore.rules check what is stored: it has the shape that is asked for. */
const toSnapshot = <T>({ name, fields, updateTime }: Document): Snapshot<T> => ({
  id: name.slice(name.lastIndexOf('/') + 1),
  data: toRecord(fields) as T,
  updatedAt: new Date(updateTime),
})

/**
 * Asks Firestore as the person, or the device, this token belongs to: firestore.rules decide, and Google checks the
 * token. The Worker has no access of its own. Null when there is nothing; throws when it is refused.
 */
async function ask(project: string, path: string, token: string): Promise<unknown> {
  const answer = await fetch(
    `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${path}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (answer.status === 404) return null
  if (answer.status === 401 || answer.status === 403) throw new Refused()
  if (!answer.ok) throw new Error(`Firestore answered ${answer.status}`)
  return answer.json()
}

export async function read<T>(
  project: string,
  path: string,
  token: string,
): Promise<Snapshot<T> | null> {
  const found = (await ask(project, path, token)) as Document | null
  return found && toSnapshot<T>(found)
}

/** The first documents of a collection. */
export async function list<T>(
  project: string,
  path: string,
  token: string,
  most: number,
): Promise<Snapshot<T>[]> {
  const found = (await ask(project, `${path}?pageSize=${most}`, token)) as {
    documents?: Document[]
  } | null
  return (found?.documents ?? []).map((document) => toSnapshot<T>(document))
}

export class Refused extends Error {}
