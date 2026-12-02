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

import {
  AjfBaseWidgetComponent,
  AjfTextWidgetInstance,
  structureIndicators,
  structureReportHeadings,
} from '@ajf/core/reports';
import {AJF_LOCALES} from '@ajf/core/chart';
import {TranslocoService} from '@ajf/core/transloco';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewEncapsulation,
} from '@angular/core';

@Component({
  selector: 'ajf-text-widget',
  host: {'class': 'ajf-widget-content'},
  templateUrl: 'text-widget.html',
  styleUrls: ['text-widget.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  standalone: false,
})
export class AjfTextWidgetComponent extends AjfBaseWidgetComponent<AjfTextWidgetInstance> {
  constructor(cdr: ChangeDetectorRef, el: ElementRef, private _ts: TranslocoService) {
    super(cdr, el);
  }

  /**
   * The text, translated, with its numbered headings and its indicator cards structured for
   * the report's styles (see `structureReportHeadings`, `structureIndicators`): computed once
   * per text and language.
   */
  get html(): string {
    // A text whose expression fails evaluates to something else than a string (false, a number).
    const raw: unknown = this.instance?.htmlText;
    const text = typeof raw === 'string' ? raw : raw == null ? '' : String(raw);
    const lang = this._ts.getActiveLang();
    if (this._html == null || this._htmlFor?.text !== text || this._htmlFor.lang !== lang) {
      const translated = text.trim() !== '' ? this._ts.translate(text) : text;
      const headings = structureReportHeadings(translated, n =>
        this._ts.translate('Section {{n}}', {n}).replace(/\{\{\s*n\s*\}\}/, n),
      );
      this._html = structureIndicators(headings, AJF_LOCALES[lang], {
        compared: this._ts.translate('compared with the previous value'),
        notAvailable: this._ts.translate('n/a'),
        noPrevious: this._ts.translate('no previous value'),
      });
      this._htmlFor = {text, lang};
    }
    return this._html;
  }
  private _html?: string;
  private _htmlFor?: {text: string; lang: string};
}
