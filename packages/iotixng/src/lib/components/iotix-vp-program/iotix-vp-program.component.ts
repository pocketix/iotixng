import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';

import { IoTiXVPBlock, IoTiXVPProgram } from '../../model/iotix-vp-program.model';
import { IoTiXVPLanguage } from '../../model/iotix-vp-language.model';
import { IoTiXVPSettings } from '../../model/iotix-vp-settings.model';
import { IotixVpTextEditorComponent } from '../iotix-vp-text-editor/iotix-vp-text-editor.component';
import { defaultSettings } from '../../util/defaultSettings';
import { captureAnalyticsEvent, setAnalyticsConsent } from '../../util/analytics';
import { hasStoredConsent, storeConsent } from '../../util/analyticsConsent';
import { NO_VIOLATIONS, ProgramViolations, validateEditorProgram } from '../../util/validation/programViolations';

@Component({
    selector: 'iotix-vp-program',
    templateUrl: './iotix-vp-program.component.html',
    styleUrls: ['./iotix-vp-program.component.css'],
    standalone: false
})
export class IotixVpProgramComponent implements OnInit, OnChanges, OnDestroy {

  @Input() program: IoTiXVPProgram;

  @Input() language: IoTiXVPLanguage;

  @Output() onProgramChange = new EventEmitter<IoTiXVPProgram>();

  @Input() settings: IoTiXVPSettings = defaultSettings;

  public undoList: string[] = [];

  public redoList: string[] = [];

  @ViewChild(IotixVpTextEditorComponent) textEditor: IotixVpTextEditorComponent;

  public trigger: number = 0;

  protected currentUndo: string;

  public displayLangDialog: boolean = false;

  public languageString: string;

  public mobileClosedVisualEditor: boolean = false;

  public mobileClosedTextEditor: boolean = !this.mobileClosedVisualEditor;

  public level = 0;

  protected timer;

  public actLanguageSyntaxError: boolean = false;

  public hasConsented: boolean = hasStoredConsent();

  /**
   * The current program's violations against the current language
   * (validateProgram), passed down to the blocks by path.
   */
  public violations: ProgramViolations = NO_VIOLATIONS;

  /** The text editor's JSON error, while its text is invalid. */
  public textSyntaxError: string | undefined;

  constructor(private cdr: ChangeDetectorRef) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['program'] || changes['language']) {
      this.revalidate();
    }
  }

  /** Validates the program against the language again; call after every change of either. */
  public revalidate() {
    this.violations = validateEditorProgram(this.program, this.language);
    this.cdr.markForCheck();
  }

  get analyticsEnabled(): boolean {
    return this.settings.analytics?.enabled ?? false;
  }

  get isAgreeVisible(): boolean {
    return this.analyticsEnabled && !this.hasConsented;
  }

  ngOnInit(): void {
    this.currentUndo = JSON.stringify(this.program);
    this.revalidate();
    setAnalyticsConsent(this.analyticsEnabled && this.hasConsented, this.settings.analytics?.apiHost);
  }

  handleAgreeClose() {
    storeConsent();
    setAnalyticsConsent(true, this.settings.analytics?.apiHost);
    captureAnalyticsEvent('data_analysis_agreed', {
      timestamp: new Date().toISOString(),
      vpl_version: 'vpl_ng'
    });
    this.hasConsented = true;
  }

  onToggleManualSync(checked: boolean) {
    captureAnalyticsEvent('toggled_manual_sync', {
      enabled: checked,
      timestamp: new Date().toISOString(),
      vpl_version: 'vpl_ng'
    });
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
  }

  onBlockChange(newBlock: IoTiXVPBlock) {
    this.program.block = newBlock;
    this.revalidate();
  }

  onTextSyntaxErrorChange(error: string | undefined) {
    this.textSyntaxError = error;
    this.cdr.markForCheck();
  }

  updateTextEditor() {
    this.textEditor?.refresh();
    this.textSyntaxError = undefined;
    this.undoList.push(this.currentUndo);
    this.currentUndo = JSON.stringify(this.program);
    if(this.redoList.length > 0) {
      this.redoList = [];
    }

    this.onProgramChange.emit(this.program);
  }

  updateVisualEditor() {
    this.program = this.textEditor.getProgram();
    this.revalidate();
    this.undoList.push(this.currentUndo);
    this.currentUndo = JSON.stringify(this.program);
    if(this.redoList.length > 0) {
      this.redoList = [];
    }

    this.onProgramChange.emit(this.program);
  }

  visualEditorUpdated() {
    this.revalidate();
    if(!this.settings.common.manualSync) {
      this.updateTextEditor();
    }
  }

  textEditorUpdated() {
    if(!this.settings.common.manualSync) {
      this.updateVisualEditor();
    }
  }

  undo() {
    if (this.undoList.length === 0) {
      return;
    }

    captureAnalyticsEvent('undo_action', {
      timestamp: new Date().toISOString(),
      vpl_version: 'vpl_ng'
    });

    this.redoList.push(JSON.stringify(this.program))
    this.program = JSON.parse(this.undoList.pop());
    this.currentUndo = JSON.stringify(this.program);
    this.textSyntaxError = undefined;
    this.revalidate();
    this.onProgramChange.emit(this.program);
  }

  redo() {
    if (this.redoList.length === 0) {
      return;
    }

    captureAnalyticsEvent('redo_action', {
      timestamp: new Date().toISOString(),
      vpl_version: 'vpl_ng'
    });

    this.undoList.push(JSON.stringify(this.program))
    this.program = JSON.parse(this.redoList.pop());
    this.currentUndo = JSON.stringify(this.program);
    this.textSyntaxError = undefined;
    this.revalidate();
    this.onProgramChange.emit(this.program);
  }

  openLangDialog() {
    this.languageString = JSON.stringify(this.language, null, 2);
    this.actLanguageSyntaxError = false;
    this.displayLangDialog = true;
  }

  checkLanguage(): IoTiXVPLanguage | undefined {
    try {
      const lang = JSON.parse(this.languageString);
      this.actLanguageSyntaxError = false;
      return lang;
    } catch(e) {
      this.actLanguageSyntaxError = true;
    }
  }

  updateLanguage() {
    const language = this.checkLanguage();
    if(language) {
      this.language = language;
      this.revalidate();
    }
  }

  public onLanguageInputChange() {
    if(this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => {
      this.checkLanguage();

      this.timer = undefined;
    }, 1000);
  }

  confirmLanguageDialog() {
    this.displayLangDialog = false;
    clearTimeout(this.timer);
    this.timer = undefined;

    this.updateLanguage();
  }

  cancelLanguageDialog() {
    this.displayLangDialog = false;
    clearTimeout(this.timer);
    this.timer = undefined;
  }
}
