import { pluginRegistry } from '@stufftr/plugins/registry';

import { identifierPlugin } from './core';

pluginRegistry.register(identifierPlugin);

export { identifierPlugin } from './core';
