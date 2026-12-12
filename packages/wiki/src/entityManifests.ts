/**
 * Lets plugins resolve entity manifests (`@stufftr/plugins/entities`) without depending
 * on this package, e.g. the list field finding the lists of the venue it saves
 */

import { provideEntityManifests } from '@stufftr/plugins/entities';
import { type EntityManifestRef, resolveEntityManifest } from './registry';

provideEntityManifests({ resolve: (ref) => resolveEntityManifest(ref as EntityManifestRef) });
