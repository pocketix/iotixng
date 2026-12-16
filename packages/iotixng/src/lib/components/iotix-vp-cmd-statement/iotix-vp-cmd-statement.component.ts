import { Component, OnInit } from '@angular/core';
import { IoTiXVPBlock, IoTiXVPCommand, IoTiXVPExpression } from '../../model/iotix-vp-program.model';
import { IoTiXVPStatementLanguage } from '../../model/iotix-vp-language.model';
import { IoTiXGVPAbstracStatement } from '../../abstract/iotix-vp-abstract-statement';
import { typeLabel } from '../../util/validation/programViolations';

const NO_DEFS: { name: string, type: unknown }[] = [];

@Component({
    selector: 'iotix-vp-cmd-statement',
    templateUrl: './iotix-vp-cmd-statement.component.html',
    styleUrls: ['./iotix-vp-cmd-statement.component.css'],
    standalone: false
})
export class IotixVpCmdStatementComponent extends IoTiXGVPAbstracStatement<IoTiXVPCommand> implements OnInit {

  public values: IoTiXVPExpression[] = [];
  
  public typing: boolean = false;

  public updating: boolean = false;

  protected timer;

  public readonly defaultstatementsLanguage: IoTiXVPStatementLanguage = {
    component: "cmd",
    label: "unknown",
    icon: "pi-bolt",
    color: "white",
    backgroundColor: "#F08080",
    extensions: {
      params: {
        type: "array",
        defs: String
      }
    }
  }

  constructor() {
    super();
  }

  ngOnInit(): void {
    super.ngOnInit();

    if(!this.statements.params) {
      this.statements.params = [];
    }
    this.values = [...this.statements.params];
  }

  protected getDefaultStatement(): IoTiXVPCommand {
    return {
      name: "unknown",
      params: []
    };
  }
  
  protected showUpdating() {
    this.updating = true;
      setTimeout(() => {
        this.updating = false;
        this.typing = false;
      }, 500);
  }

  public onInputChange(value, i) {
    this.values[i] = value;
    this.typing = true;
    if(this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => {
      this.statements.params = [...this.values];
      this.timer = undefined;
      this.showUpdating();
      this.update();
    }, 1000);
  }

  public remove(i) {
    this.values.splice(i, 1);
    this.statements.params = [...this.values];
    this.showUpdating();
    this.update();
  }

  public add() {
    this.values = [...this.values, ""];
    this.statements.params = [...this.values];
    this.showUpdating();
    this.update();
  }

  /** The defs of a structure command's params ([] for any other). */
  public get structureDefs(): { name: string, type: unknown }[] {
    const params = this.language.statements[this.statements.name]?.extensions?.params;

    return params?.type === 'structure' && Array.isArray(params.defs) ? params.defs : NO_DEFS;
  }

  /** Indexes of the params a structure command has beyond its defs. */
  public get extraParamIndexes(): number[] {
    const count = this.structureDefs.length;
    const length = Array.isArray(this.statements.params) ? this.statements.params.length : 0;

    // The same array while nothing changes, so the *ngFor binding stays stable.
    if (this.extraIndexes.from !== count || this.extraIndexes.to !== length) {
      const indexes: number[] = [];

      for (let i = count; i < length; i++) {
        indexes.push(i);
      }

      this.extraIndexes = { from: count, to: length, indexes };
    }

    return this.extraIndexes.indexes;
  }

  private extraIndexes: { from: number, to: number, indexes: number[] } = { from: 0, to: 0, indexes: [] };

  public paramTypeLabel(type: unknown): string {
    return typeLabel(type);
  }

  /** Statements the command contains (which it may not), from programs entered as text. */
  public get children(): IoTiXVPBlock {
    const block = (this.statements as { block?: unknown }).block;

    return Array.isArray(block) ? block : [];
  }

  public get hasChildren(): boolean {
    return this.children.length > 0;
  }

  public onChildrenChange(newBlock: IoTiXVPBlock) {
    const statement = this.statements as IoTiXVPCommand & { block?: IoTiXVPBlock };

    if (newBlock.length > 0) {
      statement.block = newBlock;
    } else {
      delete statement.block;
    }
  }

  // Without an explicit trackBy, *ngFor tracks primitive array items by
  // value equality - two identical (e.g. both freshly-added empty-string)
  // params would be indistinguishable to Angular's default diffing, the
  // same class of bug as keying by raw value in iotix-react.
  public trackByIndex(index: number): number {
    return index;
  }

}
