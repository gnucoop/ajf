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
import {ChangeDetectionStrategy, Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {firstValueFrom, timer} from 'rxjs';

import {AjfFormsModule} from './public_api';

function formWith(fieldType: AjfFieldType, choiceCount: number): any {
  const choices = Array.from({length: choiceCount}, (_, i) => ({
    label: `choice ${i}`,
    value: `choice ${i}`,
  }));
  return {
    choicesOrigins: [{name: 'choices', label: 'choices', type: 'fixed', choices}],
    nodes: [
      {
        id: 1,
        parent: 0,
        parentNode: 0,
        nodeType: AjfNodeType.AjfSlide,
        name: 'slide',
        label: 'slide',
        conditionalBranches: [{condition: 'true'}],
        nodes: [
          {
            id: 2,
            parent: 1,
            parentNode: 0,
            nodeType: AjfNodeType.AjfField,
            name: 'field',
            label: 'field',
            conditionalBranches: [{condition: 'true'}],
            fieldType,
            choicesOriginRef: 'choices',
          },
        ],
      },
    ],
  };
}

@Component({
  template: '<ajf-form [form]="form"></ajf-form>',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [AjfFormsModule],
})
class TestComponent {
  form: any;
}

async function settle(fixture: ComponentFixture<TestComponent>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  // The search filter is debounced; give it room.
  await firstValueFrom(timer(200));
  fixture.detectChanges();
  await fixture.whenStable();
}

function renderedChoices(): number {
  return document.querySelectorAll('.ajf-select-panel mat-option:not(.ajf-select-search-option)')
    .length;
}

function loadMoreButton(): HTMLButtonElement | null {
  return document.querySelector('.ajf-select-panel .ajf-load-more-choices');
}

for (const [kind, fieldType] of [
  ['single', AjfFieldType.SingleChoice],
  ['multiple', AjfFieldType.MultipleChoice],
] as const) {
  describe(`AjfFormRenderer ${kind} choice field, with many choices`, () => {
    beforeEach(async () => {
      TestBed.configureTestingModule({
        imports: [NoopAnimationsModule, AjfTranslocoModule, TestComponent],
      });
      await TestBed.compileComponents();
    });

    async function openSelect(choiceCount: number): Promise<ComponentFixture<TestComponent>> {
      const fixture = TestBed.createComponent(TestComponent);
      fixture.componentInstance.form = AjfFormSerializer.fromJson(formWith(fieldType, choiceCount));
      await settle(fixture);
      const trigger = fixture.nativeElement.querySelector('.mat-mdc-select-trigger') as HTMLElement;
      trigger.click();
      await settle(fixture);
      return fixture;
    }

    it('should double the rendered choices on "Load more options", until all are shown', async () => {
      const fixture = await openSelect(100);
      expect(renderedChoices()).toBe(40);

      loadMoreButton()!.click();
      await settle(fixture);
      expect(renderedChoices()).toBe(80);

      loadMoreButton()!.click();
      await settle(fixture);
      expect(renderedChoices()).toBe(100);
      expect(loadMoreButton()).toBeNull();
    });

    it('should not offer "Load more options" when every choice fits', async () => {
      await openSelect(30);
      expect(renderedChoices()).toBe(30);
      expect(loadMoreButton()).toBeNull();
    });
  });
}
