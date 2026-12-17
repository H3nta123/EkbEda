export type Kind = 'coffee' | 'cafe' | 'rest'
export type Slot = 'a' | 'b'

/** A venue: OSM ids start with n/w/r, places the couple added start with u. Short keys keep places.json small. */
export interface Place { id: string; n: string; c: Kind; y: number; x: number; a?: string; h?: string; k?: string; w?: string }
export interface Review { r: number; t: string; d: string }
export type Reviews = Record<string, Partial<Record<Slot, Review>>>
export interface Profile { uid: string; name: string }
export type Profiles = Record<Slot, Profile | null>
export type Visit = 'all' | 'been' | 'wish' | 'again' | 'new'
/** How a place shows on the map: again = been and want to return; both/one = how many of us left a review */
export type Mark = 'again' | 'both' | 'one' | 'wish' | 'none'
/** k: the kinds to show; empty means all of them. */
export interface Filters { q: string; k: Kind[]; v: Visit }
