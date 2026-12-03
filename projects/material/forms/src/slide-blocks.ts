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
  AjfBaseSlideInstance,
  AjfFieldInstance,
  AjfNodeGroupInstance,
  AjfNodeInstance,
  AjfNodeType,
  isFieldInstance,
  isRepeatingSlideInstance,
} from '@ajf/core/forms';
import {Pipe, PipeTransform} from '@angular/core';

/**
 * A run of consecutive rows on a slide page. `group` is set when the rows are
 * the fields of a labelled node group, which the renderer draws as a box; rows
 * outside any group, or inside an unlabelled one, come with `group` at null and
 * are laid out straight on the page, as they always were.
 */
export interface AjfSlideBlock {
  group: AjfNodeGroupInstance | null;
  fields: AjfFieldInstance[];
}

const isNodeGroup = (n: AjfNodeInstance): n is AjfNodeGroupInstance =>
  n.node.nodeType === AjfNodeType.AjfNodeGroup;

/**
 * Only a group with a label shows up on the page. A group is also how a schema
 * puts one visibility condition on a block of fields, and the forms written that
 * way carry no label and expect the block to read as plain rows.
 */
const isShownGroup = (n: AjfNodeInstance): n is AjfNodeGroupInstance =>
  isNodeGroup(n) && typeof n.node.label === 'string' && n.node.label.trim() !== '';

/**
 * Maps every field to the outermost labelled group around it. The form builder
 * does not nest groups, but a hand-written schema can: the outer box then holds
 * the inner group's fields too, rather than one box being drawn inside another.
 */
const groupsOf = (
  nodes: AjfNodeInstance[],
  owner: AjfNodeGroupInstance | null,
  map: Map<AjfNodeInstance, AjfNodeGroupInstance>,
): Map<AjfNodeInstance, AjfNodeGroupInstance> => {
  (nodes || []).forEach(n => {
    if (isNodeGroup(n)) {
      groupsOf(n.nodes, owner ?? (isShownGroup(n) ? n : null), map);
    } else if (owner != null) {
      map.set(n, owner);
    }
  });
  return map;
};

/**
 * Splits the fields of one slide page into blocks, so that the fields of a
 * labelled group can be rendered inside a box of their own.
 *
 * The field list is the one the renderer has always laid out -- `slideNodes[idx]`
 * for a repetition of a repeating slide, `flatNodes` otherwise -- so the order of
 * the rows does not change, only how they are wrapped.
 *
 * Impure because it reads the mutable slide instance, memoized on the identity of
 * that field list: the renderer replaces it whenever the slide's structure
 * changes (a repetition added or removed), and hands back the same array while it
 * does not, so the blocks keep their identity across checks.
 */
@Pipe({
  name: 'ajfSlideBlocks',
  pure: false,
  standalone: false,
})
export class AjfSlideBlocksPipe implements PipeTransform {
  private _lastFields: AjfNodeInstance[] | null = null;
  private _lastNodes: AjfNodeInstance[] | null = null;
  private _lastNodesLen = -1;
  private _last: AjfSlideBlock[] = [];

  transform(slide: AjfBaseSlideInstance | null, idx: number = 0): AjfSlideBlock[] {
    if (slide == null) {
      return [];
    }
    const fields: AjfNodeInstance[] =
      (isRepeatingSlideInstance(slide) ? slide.slideNodes[idx] : slide.flatNodes) || [];
    const nodes = slide.nodes || [];
    if (
      fields === this._lastFields &&
      nodes === this._lastNodes &&
      nodes.length === this._lastNodesLen
    ) {
      return this._last;
    }
    this._lastFields = fields;
    this._lastNodes = nodes;
    this._lastNodesLen = nodes.length;

    const owners = groupsOf(nodes, null, new Map());
    const blocks: AjfSlideBlock[] = [];
    fields.filter(isFieldInstance).forEach(field => {
      const group = owners.get(field) ?? null;
      const last = blocks[blocks.length - 1];
      if (last != null && last.group === group) {
        last.fields.push(field);
      } else {
        blocks.push({group, fields: [field]});
      }
    });
    this._last = blocks;
    return blocks;
  }
}
