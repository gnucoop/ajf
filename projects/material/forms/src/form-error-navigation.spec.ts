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

import {AjfFieldType, AjfFormSerializer, AjfNodeType} from '@ajf/core/forms';
import {AjfTranslocoModule} from '@ajf/core/transloco';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {firstValueFrom, timer} from 'rxjs';
import {take} from 'rxjs/operators';

import {AjfFormRenderer, AjfFormsModule} from './public_api';

/**
 * The footer reports what is left to fix and offers to page to it: the report is
 * the control, one target rather than a label with arrows beside it. These cover
 * the second half of that -- that clicking it moves the slider on a form the user
 * has only opened, which is how a saved draft reaches the renderer: no value has
 * moved, and the error positions have to be there all the same.
 */
describe('AjfFormRenderer error navigation', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AjfFormsModule, NoopAnimationsModule, AjfTranslocoModule],
    });
    await TestBed.compileComponents();
  });

  const field = (id: number, parent: number, name: string, required = false) => ({
    id,
    parent,
    parentNode: 0,
    name,
    label: name,
    nodeType: AjfNodeType.AjfField,
    fieldType: AjfFieldType.String,
    ...(required ? {validation: {notEmpty: true}} : {}),
  });

  const slide = (id: number, parent: number, name: string, nodes: any[]) => ({
    id,
    parent,
    parentNode: 0,
    name,
    label: name,
    nodeType: AjfNodeType.AjfSlide,
    conditionalBranches: [{condition: 'true'}],
    nodes,
  });

  /** Two slides, the second one holding a required field left empty. */
  async function render(hasStartMessage = false): Promise<ComponentFixture<AjfFormRenderer>> {
    const fixture = TestBed.createComponent(AjfFormRenderer);
    fixture.componentInstance.hasStartMessage = hasStartMessage;
    fixture.componentInstance.form = AjfFormSerializer.fromJson({
      nodes: [
        slide(1, 0, 'first', [field(2, 1, 'filled')]),
        slide(3, 1, 'second', [field(4, 3, 'required', true)]),
      ],
    } as any);
    fixture.detectChanges();
    await fixture.whenStable();
    await firstValueFrom(timer(300).pipe(take(1)));
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  /** The report itself, which is what the reader clicks to be taken there. */
  const status = (fixture: ComponentFixture<AjfFormRenderer>): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.ajf-form-footer-status');

  async function click(fixture: ComponentFixture<AjfFormRenderer>): Promise<void> {
    status(fixture).click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('reports the outstanding field in the footer, as one target', async () => {
    const fixture = await render();

    expect(status(fixture)).not.toBeNull();
    expect(status(fixture).tagName).toBe('BUTTON');
    // No arrows of its own: the report is the whole control.
    expect(status(fixture).querySelectorAll('button').length).toBe(0);
  });

  it('pages to the failing slide, on a form that was only opened', async () => {
    const fixture = await render();
    expect(fixture.componentInstance.formSlider.currentPage).toBe(0);

    await click(fixture);

    expect(fixture.componentInstance.formSlider.currentPage).toBe(1);
  });

  it('stays on the error when clicked again, there being only one', async () => {
    const fixture = await render();

    await click(fixture);
    await click(fixture);

    expect(fixture.componentInstance.formSlider.currentPage).toBe(1);
  });

  it('counts the start message page when paging to the error', async () => {
    const fixture = await render(true);
    expect(fixture.componentInstance.formSlider.currentPage).toBe(0);

    await click(fixture);

    // Page 0 is the message, so the second slide is page 2.
    expect(fixture.componentInstance.formSlider.currentPage).toBe(2);
  });

  /**
   * The failing field sits in a labelled group on the second slide, beside a
   * second group with nothing wrong inside; the first slide holds a group of its
   * own, failing too, so the test can tell the target page from the others.
   */
  async function renderGroups(): Promise<ComponentFixture<AjfFormRenderer>> {
    const group = (id: number, parent: number, name: string, nodes: any[]) => ({
      id,
      parent,
      parentNode: 0,
      name,
      label: name,
      nodeType: AjfNodeType.AjfNodeGroup,
      conditionalBranches: [{condition: 'true'}],
      nodes,
    });
    const fixture = TestBed.createComponent(AjfFormRenderer);
    fixture.componentInstance.form = AjfFormSerializer.fromJson({
      nodes: [
        slide(1, 0, 'first', [group(2, 1, 'away', [field(3, 2, 'awayRequired', true)])]),
        slide(4, 1, 'second', [
          group(5, 4, 'failing', [field(6, 5, 'required', true)]),
          group(7, 5, 'fine', [field(8, 7, 'optional')]),
        ]),
      ],
    } as any);
    fixture.detectChanges();
    await fixture.whenStable();
    await firstValueFrom(timer(300).pipe(take(1)));
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  /** Whether each group, by its title, is folded. */
  const folded = (fixture: ComponentFixture<AjfFormRenderer>): {[label: string]: boolean} => {
    const result: {[label: string]: boolean} = {};
    fixture.componentInstance.groupBoxes.forEach(box => {
      result[box.instance.node.label] = box.collapsed;
    });
    return result;
  };

  it('opens a folded group holding the failing field it pages to', async () => {
    const fixture = await renderGroups();
    fixture.nativeElement
      .querySelectorAll('.ajf-node-group-toggle')
      .forEach((b: HTMLButtonElement) => b.click());
    fixture.detectChanges();
    await fixture.whenStable();
    expect(folded(fixture)).toEqual({away: true, failing: true, fine: true});

    // On the first page already, so the first error after it is on the second.
    await click(fixture);

    expect(fixture.componentInstance.formSlider.currentPage).toBe(1);
    // The group with the error opens; the one beside it with nothing wrong, and
    // the failing one on the page that was left, stay as the reader set them.
    expect(folded(fixture)).toEqual({away: true, failing: false, fine: true});
    const rows = Array.from(
      fixture.nativeElement.querySelectorAll('ajf-node-group .ajf-field-label label'),
    ).map(l => (l as HTMLElement).textContent!.trim());
    expect(rows).toEqual(['en.required']);
  });
});
