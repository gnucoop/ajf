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

import {AjfDataset} from '../dataset/dataset';
import {AjfBaseWidget} from './base-widget';

export interface AjfDataWidget extends AjfBaseWidget {
  dataset: AjfDataset[] | AjfDataset[][];
  /**
   * Shown in the widget header, next to the download action. Text with expressions
   * between double square brackets, as a text widget: "Answers: [[n_answers]]".
   */
  title?: string;
  /** A second, muted line under the title, in the same format. */
  subtitle?: string;
}
