export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url: string;
  role: string;
}

export interface Location {
  lat: number;
  lng: number;
  accuracy?: number;
  city?: string;
}

export interface Driver {
  id: string;
  name: string;
  rating: number;
  vehicle: string;
  plate: string;
  avatar: string;
  eta: number;
}

export type TripStatus =
  | 'idle'
  | 'locating'
  | 'selecting'
  | 'searching'
  | 'found'
  | 'traveling'
  | 'arrived';