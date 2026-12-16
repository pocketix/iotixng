import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { IoTiXVPLanguage, IoTiXVPVariable } from '../../model/iotix-vp-language.model';
import { checkEditorCondition } from '../../util/validation/programViolations';
import { ConditionProblem } from '../../util/validation/ProgramValidator';
import { captureAnalyticsEvent } from '../../util/analytics';

@Component({
    selector: 'iotix-vp-expression',
    templateUrl: './iotix-vp-expression.component.html',
    styleUrls: ['./iotix-vp-expression.component.css'],
    standalone: false
})
export class IotixVpExpressionComponent implements OnInit, OnDestroy {

  @ViewChild('expTextArea', { static: false }) textarea: ElementRef;

  @Input() language: IoTiXVPLanguage;

  @Input() value;

  @Input() backgroundColor: string = "#f5f5f5";

  @Input() color: string = "#495057";

  @Input() blockType?: string;

  /**
   * Whether the value is a condition, which the expression dialog checks
   * with the interpreter's grammar (checkCondition). Command params are plain
   * values, not conditions, so the cmd statement turns this off.
   */
  @Input() isCondition: boolean = true;

  /** The validator's marker for this field ('error' red, 'incomplete' amber), from the program's violations. */
  @Input() state?: 'error' | 'incomplete';

  @Output() onValueChanged: EventEmitter<string> = new EventEmitter<string>();

  protected timer;

  public displayExpDialog: boolean = false;

  public dialogExpressionString: string = "";

  public actExpSyntaxError: boolean = false;

  /** The dialog text's problems (checkCondition), shown under the text area. */
  public dialogProblems: ConditionProblem[] = [];

  public variables: IoTiXVPVariable[] = [];

  public selectedVariable: IoTiXVPVariable;

  protected isChanged: boolean = false;

  constructor(private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    if(this.language.variables) {
      this.variables = this.language.variables;
    }
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
  }

  onInputChanged(e) {
    this.isChanged = true;
    this.onValueChanged.emit(e.target.value);
  }

  onInputBlur() {
    if (this.isChanged) {
      captureAnalyticsEvent('updated_expression_input_field', {
        expression: this.value,
        block_type: this.blockType,
        timestamp: new Date().toISOString(),
        vpl_version: 'vpl_ng'
      });

      this.isChanged = false;
    }
  }

  inputClicked(e) {
    e.stopPropagation();
    return false;
  }

  buttonClicked(e) {
    e.stopPropagation();
    this.openExpDialog();
    return false;
  }

  openExpDialog() {
    this.dialogExpressionString = this.value ?? "";
    // Checked on opening too, so a condition that arrived by paste or load
    // is flagged before the user types anything.
    this.checkExpression();
    this.displayExpDialog = true;

    captureAnalyticsEvent('opened_expression_editor', {
      timestamp: new Date().toISOString(),
      vpl_version: 'vpl_ng'
    });
  }

  // In the open list a long name wraps after a dot first ("Water Level." |
  // "lvl_measurement_percent_full"); a piece wider than the list breaks anywhere.
  variableParts(label: string): string[] {
    return label.match(/[^.]*\.|[^.]+/g) ?? [label];
  }

  addVariable() {
    const selectedVariable = this.selectedVariable?.label ?? "";

    const startPos = this.textarea.nativeElement.selectionStart;
    const endPos = this.textarea.nativeElement.selectionEnd;

    this.dialogExpressionString = this.dialogExpressionString.substring(0, startPos) + selectedVariable + this.dialogExpressionString.substring(endPos, this.dialogExpressionString.length);

    this.textarea.nativeElement.focus();
    this.textarea.nativeElement.setSelectionRange(startPos + selectedVariable.length, startPos + selectedVariable.length);
    this.checkExpression();

    captureAnalyticsEvent('added_variable_to_expression', {
      variable: selectedVariable,
      timestamp: new Date().toISOString(),
      vpl_version: 'vpl_ng'
    });
  }

  checkExpression(): boolean {
    this.dialogProblems = this.isCondition ? checkEditorCondition(this.dialogExpressionString ?? "", this.language) : [];
    this.actExpSyntaxError = this.dialogProblems.length > 0;

    return !this.actExpSyntaxError;
  }

  updateExpression() {
    if(this.checkExpression()) {
      this.value = this.dialogExpressionString;
      this.onValueChanged.emit(this.value);

      captureAnalyticsEvent('updated_expression_dialog', {
        expression: this.value,
        block_type: this.blockType,
        timestamp: new Date().toISOString(),
        vpl_version: 'vpl_ng'
      });
    }
  }

  public onExpressionInputChange() {
    if(this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    // Checked on every edit. Runs in the input event handler, which marks
    // the view for check itself; markForCheck keeps it explicit.
    this.checkExpression();
    this.cdr.markForCheck();
  }

  confirmExpressionDialog() {
    this.displayExpDialog = false;
    clearTimeout(this.timer);
    this.timer = undefined;

    this.updateExpression();
  }

  cancelExpressionDialog() {
    this.displayExpDialog = false;
    clearTimeout(this.timer);
    this.timer = undefined;
  }

}
