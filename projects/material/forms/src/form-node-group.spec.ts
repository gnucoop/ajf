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
  AjfFieldType,
  AjfFormRendererService,
  AjfFormSerializer,
  AjfNodeType,
} from '@ajf/core/forms';
import {AjfTranslocoModule} from '@ajf/core/transloco';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {firstValueFrom, timer} from 'rxjs';
import {take} from 'rxjs/operators';

import {AjfFormRenderer, AjfFormsModule} from './public_api';

/**
 * A node group is a bracket around the fields it holds: it carries a visibility
 * condition for the whole block, and when it has a label it is drawn as a box
 * around its rows. These check that the fields inside one reach the page, in
 * order, and that only a labelled group shows up as a box.
 */
describe('AjfFormRenderer node groups', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AjfFormsModule, NoopAnimationsModule, AjfTranslocoModule],
    });
    await TestBed.compileComponents();
  });

  const field = (id: number, parent: number, name: string) => ({
    id,
    parent,
    parentNode: 0,
    name,
    label: name,
    nodeType: AjfNodeType.AjfField,
    fieldType: AjfFieldType.String,
  });

  const group = (visibility?: {condition: string}, parent = 2, label = 'group') => ({
    id: 3,
    parent,
    parentNode: 0,
    name: 'group',
    label,
    nodeType: AjfNodeType.AjfNodeGroup,
    conditionalBranches: [{condition: 'true'}],
    ...(visibility ? {visibility} : {}),
    nodes: [field(4, 3, 'inside1'), field(5, 4, 'inside2')],
  });

  /** The fields actually laid out, in order, by the name on each row's label. */
  const visibleRows = (fixture: ComponentFixture<AjfFormRenderer>): string[] =>
    Array.from(fixture.nativeElement.querySelectorAll('ajf-field-row'))
      .filter(row => !(row as HTMLElement).classList.contains('ajf-hidden-row'))
      .map(row => {
        const label = (row as HTMLElement).querySelector('.ajf-field-label label');
        return label != null ? label.textContent!.trim() : '';
      });

  async function render(slide: any): Promise<ComponentFixture<AjfFormRenderer>> {
    const fixture = TestBed.createComponent(AjfFormRenderer);
    fixture.componentInstance.form = AjfFormSerializer.fromJson({nodes: [slide]} as any);
    fixture.detectChanges();
    await fixture.whenStable();
    await firstValueFrom(timer(300).pipe(take(1)));
    fixture.detectChanges();
    return fixture;
  }

  const slide = (nodeType: AjfNodeType, nodes: any[]) => ({
    id: 1,
    parent: 0,
    parentNode: 0,
    name: 'slide',
    label: 'slide',
    nodeType,
    conditionalBranches: [{condition: 'true'}],
    ...(nodeType === AjfNodeType.AjfRepeatingSlide ? {minReps: 1, maxReps: 3} : {}),
    nodes,
  });

  it('renders the fields of a group in a slide', async () => {
    const fixture = await render(slide(AjfNodeType.AjfSlide, [field(2, 1, 'outside'), group()]));

    expect(visibleRows(fixture)).toEqual(['en.outside', 'en.inside1', 'en.inside2']);
  });

  it('renders the fields of a group carrying a visibility condition', async () => {
    const fixture = await render(
      slide(AjfNodeType.AjfSlide, [field(2, 1, 'outside'), group({condition: 'true'})]),
    );

    expect(visibleRows(fixture)).toEqual(['en.outside', 'en.inside1', 'en.inside2']);
  });

  it('renders the fields of a group inside a repeating slide', async () => {
    const fixture = await render(
      slide(AjfNodeType.AjfRepeatingSlide, [field(2, 1, 'outside'), group()]),
    );

    expect(visibleRows(fixture)).toEqual(['en.outside', 'en.inside1', 'en.inside2']);
  });

  /** The names under which the form context stores its fields. */
  const contextNames = async (): Promise<string[]> => {
    const svc = TestBed.inject(AjfFormRendererService);
    const fg = (await firstValueFrom(svc.formGroup.pipe(take(1))))!;
    return Object.keys(fg.controls)
      .filter(k => !k.startsWith('$'))
      .sort();
  };

  it('stores the fields of a group under their own name, with no repetition suffix', async () => {
    await render(slide(AjfNodeType.AjfSlide, [field(2, 1, 'outside'), group()]));

    expect(await contextNames()).toEqual(['inside1', 'inside2', 'outside']);
  });

  it('gives the fields of a group in a repeating slide the slide suffix only', async () => {
    await render(slide(AjfNodeType.AjfRepeatingSlide, [field(2, 1, 'outside'), group()]));

    expect(await contextNames()).toEqual(['inside1__0', 'inside2__0', 'outside__0', 'slide']);
  });

  it('shows the fields of a group only while its visibility condition holds', async () => {
    // The condition names a field declared after the group, which is how the
    // form builder lays this out: a block of fields switched on by an answer
    // further down the slide.
    const fixture = await render(
      slide(AjfNodeType.AjfSlide, [group({condition: 'trigger'}, 1), field(2, 3, 'trigger')]),
    );
    const svc = TestBed.inject(AjfFormRendererService);
    const fg = (await firstValueFrom(svc.formGroup.pipe(take(1))))!;

    const settle = async () => {
      await fixture.whenStable();
      await firstValueFrom(timer(400).pipe(take(1)));
      fixture.detectChanges();
    };

    expect(visibleRows(fixture)).toEqual(['en.trigger']);

    fg.controls['trigger'].setValue('yes');
    await settle();
    expect(visibleRows(fixture)).toEqual(['en.inside1', 'en.inside2', 'en.trigger']);

    fg.controls['trigger'].setValue(null);
    await settle();
    expect(visibleRows(fixture)).toEqual(['en.trigger']);
  });

  /** Each visible group box: its title, and the rows inside it. */
  const boxes = (fixture: ComponentFixture<AjfFormRenderer>) =>
    Array.from(fixture.nativeElement.querySelectorAll('ajf-node-group'))
      .filter(box => !(box as HTMLElement).classList.contains('ajf-hidden-group'))
      .map(box => {
        const el = box as HTMLElement;
        return {
          label: el.querySelector('.ajf-node-group-label')!.textContent!.trim(),
          rows: Array.from(el.querySelectorAll('ajf-field-row .ajf-field-label label')).map(l =>
            l.textContent!.trim(),
          ),
        };
      });

  it('draws a labelled group as a box around its fields', async () => {
    const fixture = await render(slide(AjfNodeType.AjfSlide, [field(2, 1, 'outside'), group()]));

    expect(boxes(fixture)).toEqual([{label: 'en.group', rows: ['en.inside1', 'en.inside2']}]);
    const box = fixture.nativeElement.querySelector('.ajf-node-group') as HTMLElement;
    expect(box.getAttribute('role')).toBe('group');
    expect(box.getAttribute('aria-labelledby')).toBe(
      box.querySelector('.ajf-node-group-label')!.id,
    );
  });

  it('draws no box for a group without a label', async () => {
    const fixture = await render(
      slide(AjfNodeType.AjfSlide, [field(2, 1, 'outside'), group(undefined, 2, '')]),
    );

    expect(fixture.nativeElement.querySelector('ajf-node-group')).toBeNull();
    expect(visibleRows(fixture)).toEqual(['en.outside', 'en.inside1', 'en.inside2']);
  });

  it('draws a labelled group as a box in each repetition of a repeating slide', async () => {
    const fixture = await render(
      slide(AjfNodeType.AjfRepeatingSlide, [field(2, 1, 'outside'), group()]),
    );

    expect(boxes(fixture)).toEqual([{label: 'en.group', rows: ['en.inside1', 'en.inside2']}]);
  });

  it('hides the box of a group while its visibility condition does not hold', async () => {
    const fixture = await render(
      slide(AjfNodeType.AjfSlide, [group({condition: 'trigger'}, 1), field(2, 3, 'trigger')]),
    );
    const svc = TestBed.inject(AjfFormRendererService);
    const fg = (await firstValueFrom(svc.formGroup.pipe(take(1))))!;
    const settle = async () => {
      await fixture.whenStable();
      await firstValueFrom(timer(400).pipe(take(1)));
      fixture.detectChanges();
    };

    expect(boxes(fixture)).toEqual([]);

    fg.controls['trigger'].setValue('yes');
    await settle();
    expect(boxes(fixture)).toEqual([{label: 'en.group', rows: ['en.inside1', 'en.inside2']}]);

    fg.controls['trigger'].setValue(null);
    await settle();
    expect(boxes(fixture)).toEqual([]);
  });

  it('starts a group open, and folds and unfolds it from the toggle in its title bar', async () => {
    const fixture = await render(slide(AjfNodeType.AjfSlide, [field(2, 1, 'outside'), group()]));
    const toggle = () =>
      fixture.nativeElement.querySelector('.ajf-node-group-toggle') as HTMLButtonElement;
    const click = async () => {
      toggle().click();
      await fixture.whenStable();
      fixture.detectChanges();
    };

    expect(toggle().type).toBe('button');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(toggle().textContent!.trim()).toBe('expand_less');
    expect(boxes(fixture)).toEqual([{label: 'en.group', rows: ['en.inside1', 'en.inside2']}]);

    await click();
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(toggle().textContent!.trim()).toBe('expand_more');
    expect(boxes(fixture)).toEqual([{label: 'en.group', rows: []}]);
    expect(visibleRows(fixture)).toEqual(['en.outside']);

    await click();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(boxes(fixture)).toEqual([{label: 'en.group', rows: ['en.inside1', 'en.inside2']}]);
  });
});
