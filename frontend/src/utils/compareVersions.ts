import type { Requirement } from "../types"

export interface FieldChange {
    name: string
    before: string
    after: string
}

export interface Change {
    before: Requirement
    after: Requirement
    fields: FieldChange[]
}

export interface Comparison {
    added: Requirement[]
    removed: Requirement[]
    modified: Change[]
}

// Which visible fields differ between two copies of a requirement?
export function changedFields(before: Requirement, after: Requirement): FieldChange[] {
    const rows: [string, string, string][] = [
        ["Title", before.title, after.title],
        ["Description", before.description, after.description],
        ["Status", before.status, after.status],
        ["Owner", before.owner.role, after.owner.role],
        ["Deliverable", before.is_deliverable ? "yes" : "no", after.is_deliverable ? "yes" : "no"]
    ]

    return rows
        .filter(([, oldValue, newValue]) => oldValue !== newValue)
        .map(([name, oldValue, newValue]) => ({ name, before: oldValue, after: newValue }))
}

export function sameTitle(a: Requirement, b: Requirement): boolean {
    return a.title.trim().toLowerCase() === b.title.trim().toLowerCase()
}

export function compareRequirements(
    oldList: Requirement[],
    newList: Requirement[]
): Comparison {
    const result: Comparison = { added: [], removed: [], modified: [] }
    const matched = new Set<string>()

    for (const after of newList) {

        // 1. Find the old copy: by ID first, then by title.
        const before =
            oldList.find(item => item.id === after.id) ??
            oldList.find(item =>
                !matched.has(item.id) &&
                !newList.some(other => other.id === item.id) &&
                sameTitle(item, after)
            )

        // 2. No old copy means it is new.
        if (!before) {
            result.added.push(after)
            continue
        }

        // 3. Found: remember it, and record any differences.
        matched.add(before.id)
        const fields = changedFields(before, after)

        if (fields.length > 0) {
            result.modified.push({ before, after, fields })
        }
    }

    // 4. Old items that nothing matched were removed.
    result.removed = oldList.filter(item => !matched.has(item.id))

    return result
}