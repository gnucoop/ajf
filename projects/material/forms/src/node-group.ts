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

import {AjfFieldInstance, AjfNodeGroupInstance, nodeInstanceCompleteName} from '@ajf/core/forms';
import {BooleanInput, coerceBooleanProperty} from '@angular/cdk/coercion';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostBinding,
  Input,
  OnDestroy,
  ViewEncapsulation,
} from '@angular/core';
import {Subscription} from 'rxjs';

let nextId = 0;

/**
 * A labelled node group, drawn as a box around the rows of its fields, with a
 * toggle in its title bar that folds the rows away. Groups
 * without a label never reach this component: the renderer lays their fields out
 * as plain rows (see `AjfSlideBlocksPipe`).
 *
 * The rows inside are ordinary `<ajf-field-row>`s. On a page laid out in columns
 * the box spans the full width and passes the page's columns on to its rows as a
 * subgrid, so the fields in a group line up with the ones outside it.
 */
@Component({
  selector: 'ajf-node-group',
  templateUrl: 'node-group.html',
  styleUrls: ['node-group.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  standalone: false,
})
export class AjfNodeGroupBox implements OnDestroy {
  @Input()
  set instance(instance: AjfNodeGroupInstance) {
    this._instance = instance;
    // The group's visibility is mutated in place, and the renderer announces it
    // on `updatedEvt`, as it does for fields.
    this._instanceSub.unsubscribe();
    this._instanceSub = instance
      ? instance.updatedEvt.subscribe(() => this._cdr.markForCheck())
      : Subscription.EMPTY;
  }
  get instance(): AjfNodeGroupInstance {
    return this._instance;
  }
  private _instance!: AjfNodeGroupInstance;
  private _instanceSub: Subscription = Subscription.EMPTY;

  /** The group's fields, in page order. */
  @Input() fields: AjfFieldInstance[] = [];

  @Input()
  set readonly(readonly: boolean) {
    this._readonly = coerceBooleanProperty(readonly);
  }
  get readonly(): boolean {
    return this._readonly;
  }
  private _readonly = false;

  readonly labelId = `ajf-node-group-label-${nextId++}`;

  /**
   * Whether the group's rows are folded away under its title. A group starts
   * open; the state belongs to this box alone, so each repetition of a repeating
   * slide folds on its own.
   */
  collapsed = false;

  toggle(): void {
    this.collapsed = !this.collapsed;
  }

  constructor(
    private _cdr: ChangeDetectorRef,
    private _el: ElementRef<HTMLElement>,
  ) {}

  /** The host element, for telling which slider page the group sits on. */
  get element(): HTMLElement {
    return this._el.nativeElement;
  }

  /** Whether a field of the group on show is failing validation. */
  get hasErrors(): boolean {
    return this.fields.some(f => f.visible && !f.valid);
  }

  /**
   * Opens the group if it is folded over a failing field, so error navigation
   * lands on something the reader can see and fix. A folded group with nothing
   * wrong inside stays as the reader left it.
   */
  revealErrors(): void {
    if (this.collapsed && !this.hidden && this.hasErrors) {
      this.collapsed = false;
      this._cdr.markForCheck();
    }
  }

  ngOnDestroy(): void {
    this._instanceSub.unsubscribe();
  }

  /**
   * Dropped on the host, like a hidden row, so a hidden group leaves no empty
   * box -- nor an empty grid cell -- behind. Truthy rather than `=== false`, for
   * the same reason as on `AjfFieldRow`.
   */
  @HostBinding('class.ajf-hidden-group')
  get hidden(): boolean {
    return this._instance == null || !this._instance.visible;
  }

  trackField(_: number, field: AjfFieldInstance): string {
    return nodeInstanceCompleteName(field);
  }

  static ngAcceptInputType_readonly: BooleanInput;
}
