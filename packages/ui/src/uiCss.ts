import { primitivesCss } from './primitivesCss';
import { tokensCss } from './tokensCss';

/** Tokens and primitives in one stylesheet, as shipped in `@stufftr/ui/ui.css` */
export const uiCss = (): string => `${tokensCss()}\n${primitivesCss()}`;
