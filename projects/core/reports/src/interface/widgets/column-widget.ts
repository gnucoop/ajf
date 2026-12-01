/**
 * @license
 * Copyright (C) Gnucoop soc. coop.
 *
 * This file is part of the Advanced JSON forms (ajf).
 *
 * Advanced JSON forms (ajf) is free software: you can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the License,
 * or (at your option) any later version.
 *
 * Advanced JSON forms (ajf) is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero
 * General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with Advanced JSON forms (ajf).
 * If not, see http://www.gnu.org/licenses/.
 *
 */

import {AjfWidgetType} from './widget-type';
import {AjfWidgetWithContent} from './widget-with-content';

export interface AjfColumnWidget extends AjfWidgetWithContent {
  widgetType: AjfWidgetType.Column;
  /**
   * When set, the content is laid out as a grid of at most this many columns (1 to 4),
   * fewer on narrow screens: at most 2 up to 1024px wide, 1 up to 900px.
   * When absent, the content is stacked.
   */
  maxColumns?: number;
}
