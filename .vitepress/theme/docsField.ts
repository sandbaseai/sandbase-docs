import type { InjectionKey, ShallowRef } from 'vue'

export type FieldHint = { direction: 'request' | 'response'; name: string }
type AskField = (event: MouseEvent, field: FieldHint) => void

// DocsAgent and ApiReferencePage are mounted in sibling layout slots.
export const docsFieldKey: InjectionKey<ShallowRef<AskField | undefined>> = Symbol('docsField')
