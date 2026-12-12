/**
 * @stufftr/plugin-geo - Core entrypoint
 *
 * Import this for headless usage (validation, serialization).
 * Import '@stufftr/plugin-geo/web' for the Leaflet map components.
 */
export {
  geoPlugin,
  encodeGeohash,
  decodeGeohash,
  type GeoPluginConfig,
  type GeoCoordinates,
} from './core';
