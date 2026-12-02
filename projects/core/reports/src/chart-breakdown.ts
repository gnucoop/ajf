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
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewEncapsulation,
} from '@angular/core';

/** A field a chart can be broken down by. */
export interface AjfChartBreakdownOption {
  name: string;
  label: string;
}

/**
 * "Break down by", in a chart's header beside its download action: the fields the chart can be
 * broken down by, and None. Styled with the download menu (widget-export.scss).
 */
@Component({
  selector: 'ajf-chart-breakdown',
  templateUrl: 'chart-breakdown.html',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class AjfChartBreakdownMenu {
  @Input() options: AjfChartBreakdownOption[] = [];
  /** The name of the field the chart is broken down by, or null. */
  @Input() selected: string | null = null;
  @Output() readonly selectedChange = new EventEmitter<string | null>();

  open = false;

  constructor(private _el: ElementRef<HTMLElement>, private _cdr: ChangeDetectorRef) {}

  get selectedLabel(): string | null {
    return this.options.find(o => o.name === this.selected)?.label ?? null;
  }

  toggle(): void {
    this.open ? this.close(false) : this._openMenu();
  }

  choose(name: string | null): void {
    this.close();
    if (name !== this.selected) {
      this.selected = name;
      this.selectedChange.emit(name);
    }
  }

  close(focusTrigger = true): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    this._cdr.markForCheck();
    if (focusTrigger) {
      this._el.nativeElement.querySelector<HTMLElement>('.ajf-breakdown-btn')?.focus();
    }
  }

  /** Escape closes the menu; the arrows move between its entries. */
  onKeydown(event: KeyboardEvent): void {
    if (!this.open) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    event.preventDefault();
    const items = this._items();
    const current = items.indexOf(document.activeElement as HTMLElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = current < 0 ? 0 : (current + step + items.length) % items.length;
    items[next]?.focus();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open && !this._el.nativeElement.contains(event.target as Node)) {
      this.close(false);
    }
  }

  private _openMenu(): void {
    this.open = true;
    this._cdr.detectChanges();
    const items = this._items();
    (items.find(i => i.getAttribute('aria-checked') === 'true') ?? items[0])?.focus();
  }

  private _items(): HTMLElement[] {
    return Array.from(this._el.nativeElement.querySelectorAll<HTMLElement>('.ajf-breakdown-item'));
  }
}
