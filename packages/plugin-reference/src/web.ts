import { pluginRegistry } from '@stufftr/plugins/registry';

import { referencePlugin } from './core';
import './web/input';
import './web/view';

pluginRegistry.register({
  ...referencePlugin,
  inputTagName: 'str-reference-input',
  viewTagName: 'str-reference-view',
});

export { referencePlugin } from './core';
