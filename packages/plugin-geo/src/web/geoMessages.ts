/** User-facing text of <str-geo-input>, with English defaults apps override (`messages`) */

export interface GeoMessages {
  searchPlaceholder: string;
  search: string;
  searching: string;
  locate: string;
  locateFailed: string;
  latitude: string;
  longitude: string;
  geohash: (geohash: string) => string;
  hint: string;
}

export const DEFAULT_GEO_MESSAGES: GeoMessages = {
  searchPlaceholder: 'Search for a place...',
  search: 'Search',
  searching: 'Searching...',
  locate: 'Use my location',
  locateFailed: "Your location isn't available",
  latitude: 'Latitude',
  longitude: 'Longitude',
  geohash: (geohash) => `Geohash: ${geohash}`,
  hint: 'Click on the map or search to set location',
};
