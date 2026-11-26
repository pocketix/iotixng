import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IoTiXVPBlock, IoTiXVPStatement, } from '../../model/iotix-vp-program.model';
import { IoTiXVPLanguage, IoTiXVPStatementLanguage } from '../../model/iotix-vp-language.model';
import { captureAnalyticsEvent } from '../../util/analytics';
import { NO_VIOLATIONS, ProgramViolations, ViolationMessage } from '../../util/validation/programViolations';

@Component({
    selector: 'iotix-vp-block',
    templateUrl: './iotix-vp-block.component.html',
    styleUrls: ['./iotix-vp-block.component.css'],
    standalone: false
})
export class IotixVpBlockComponent {

  @Input() block: IoTiXVPBlock;
  
  @Input() language: IoTiXVPLanguage;

  @Input() parent: IoTiXVPStatement = {
    name: "_"
  };

  @Output() onUpdate: EventEmitter<void> = new EventEmitter<void>();

  @Output() blockChange: EventEmitter<IoTiXVPBlock> = new EventEmitter<IoTiXVPBlock>();

  @Input() level: number = 0;

  /** This block's path in the program: `block` for the program's own, `block[0].block` for a statement's. */
  @Input() path: string = 'block';

  /** The program's violations, passed down to every statement in the block. */
  @Input() violations: ProgramViolations = NO_VIOLATIONS;

  /** Whether the block offers the + (add statement) button. Off for statements a command contains. */
  @Input() canAdd: boolean = true;

  public displayDialog: boolean = false;

  public selectedAddStatement: IoTiXVPStatementLanguage & { id: string };

  public recommendedAddStatements: (IoTiXVPStatementLanguage & { id: string })[] = [];

  constructor() { }

  public up(statement: IoTiXVPStatement, i: number) {
    if(i > 0) {
      const newBlock = [...this.block];
      [newBlock[i - 1], newBlock[i]] = [newBlock[i], newBlock[i - 1]];
      this.replaceBlock(newBlock);

      captureAnalyticsEvent('moved_statement', {
        movement: 'moved_up',
        timestamp: new Date().toISOString(),
        vpl_version: 'vpl_ng'
      });
    }
  }

  public down(statement: IoTiXVPStatement, i: number) {
    if(i < this.block.length-1) {
      const newBlock = [...this.block];
      [newBlock[i], newBlock[i + 1]] = [newBlock[i + 1], newBlock[i]];
      this.replaceBlock(newBlock);

      captureAnalyticsEvent('moved_statement', {
        movement: 'moved_down',
        timestamp: new Date().toISOString(),
        vpl_version: 'vpl_ng'
      });
    }
  }

  public delete(statement: IoTiXVPStatement, i: number) {
    captureAnalyticsEvent('removed_statement', {
      type: this.block[i].name,
      timestamp: new Date().toISOString(),
      vpl_version: 'vpl_ng'
    });

    const newBlock = [...this.block];
    newBlock.splice(i, 1);
    this.replaceBlock(newBlock);
  }

  public add() {
    if(this.selectedAddStatement) {
      // With the fields its component would add on creation (params, or
      // condition and block), so the program validated right after adding
      // already has them.
      const component = this.selectedAddStatement.component;
      const statement: IoTiXVPStatement = component === 'cmd'
        ? { name: this.selectedAddStatement.id, params: [] }
        : component === 'compound'
          ? { name: this.selectedAddStatement.id, condition: "", block: [] }
          : { name: this.selectedAddStatement.id };
      const newBlock = [...this.block, statement];
      this.replaceBlock(newBlock);

      captureAnalyticsEvent('added_statement', {
        statement: this.selectedAddStatement.id,
        timestamp: new Date().toISOString(),
        vpl_version: 'vpl_ng'
      });
    }
  }

  private replaceBlock(newBlock: IoTiXVPBlock) {
    this.block = newBlock;
    this.blockChange.emit(newBlock);
    this.update();
  }

  public trackByIndex(index: number): number {
    return index;
  }

  public statementPath(i: number): string {
    return `${this.path}[${i}]`;
  }

  /** Messages of this block itself (an empty block). */
  get blockMessages(): ViolationMessage[] {
    return this.violations.blockMessages(this.path, this.language);
  }

  public statementMessages(i: number): ViolationMessage[] {
    return this.violations.statementMessages(this.statementPath(i), this.language);
  }

  public statementTooltip(i: number): string | undefined {
    return this.violations.statementTooltip(this.statementPath(i), this.language);
  }

  public isArray(value: unknown): boolean {
    return Array.isArray(value);
  }

  public hasChildren(statement: IoTiXVPStatement): boolean {
    const block = (statement as { block?: unknown }).block;

    return Array.isArray(block) && block.length > 0;
  }

  /** A changed block of a statement this block renders without its own component (an unknown statement). */
  public onChildBlockChange(statement: IoTiXVPStatement, newBlock: IoTiXVPBlock) {
    (statement as { block?: IoTiXVPBlock }).block = newBlock;
  }

  public searchSuggestedValues(value) {
    let query = ((value.query) as String).toLowerCase()
    
    // recommended statements
    this.recommendedAddStatements = [];

    // built-in statement models
    Object.entries(this.language.statements).forEach(([key, val]) => {
      if(
        (!val.levels || val.levels.includes(this.level)) &&
        (!val.avoidLevels || !val.avoidLevels.includes(this.level)) &&
        (!val.parents || val.parents.includes(this.parent.name)) &&
        (!val.avoidParents || !val.avoidParents.includes(this.parent.name)))
      {
        if(key.startsWith(query)) {
          this.recommendedAddStatements.push({
            id: key,
            ...val
          });
        }
      }
    });
  }

  update() {
    this.onUpdate.emit();
  }

}
