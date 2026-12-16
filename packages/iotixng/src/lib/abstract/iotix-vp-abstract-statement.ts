import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { IoTiXVPAbstractStatement } from "../model/iotix-vp-program.model";
import { IoTiXVPLanguage } from "../model/iotix-vp-language.model";
import { NO_VIOLATIONS, ProgramViolations, ViolationMessage } from "../util/validation/programViolations";

@Component({
    template: '',
    standalone: false
})
export abstract class IoTiXGVPAbstracStatement<T extends IoTiXVPAbstractStatement> implements OnInit {

  @Input() statements: T;

  @Input() language: IoTiXVPLanguage;

  @Input() blockLength: number;

  @Input() position: number = -1;

  @Input() parent: IoTiXVPAbstractStatement;

  @Input() level: number = 0;

  /** This statement's path in the program, e.g. `block[0].block[1]`. */
  @Input() path: string = '';

  /**
   * The program's violations (validateProgram, run by the program component).
   * The markers of this statement, its condition and its params come from here.
   */
  @Input() violations: ProgramViolations = NO_VIOLATIONS;

  @Output() onUp: EventEmitter<void> = new EventEmitter<void>();

  @Output() onDown: EventEmitter<void> = new EventEmitter<void>();

  @Output() onDelete: EventEmitter<void> = new EventEmitter<void>();

  @Output() onUpdate: EventEmitter<void> = new EventEmitter<void>();

  public constructor() {
  }

  public ngOnInit(): void {
    if(!this.statements) {
      this.statements = this.getDefaultStatement();
    }
  }

  protected abstract getDefaultStatement(): T;

  /** Whether the statement has a violation that is not only "incomplete" (red marker). */
  get hasError(): boolean {
    return this.violations.statementState(this.path) === 'error';
  }

  /** Whether all of the statement's violations are "incomplete" (amber marking). */
  get isIncomplete(): boolean {
    return this.violations.statementState(this.path) === 'incomplete';
  }

  get messages(): ViolationMessage[] {
    return this.violations.statementMessages(this.path, this.language);
  }

  /** The `error` (tooltip and red marker) of the statement shell. */
  get errorText(): string | undefined {
    return this.hasError ? this.violations.statementTooltip(this.path, this.language) : undefined;
  }

  get conditionState(): 'error' | 'incomplete' | undefined {
    return this.violations.fieldState(`${this.path}.condition`);
  }

  paramState(i: number): 'error' | 'incomplete' | undefined {
    return this.violations.fieldState(`${this.path}.params[${i}]`);
  }

  up() {
    this.onUp.emit();
  }

  down() {
    this.onDown.emit();
  }

  delete() {
    this.onDelete.emit();
  }

  update() {
    this.onUpdate.emit();
  }
}
