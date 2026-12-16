import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ViolationMessage } from '../../util/validation/programViolations';


@Component({
    selector: 'iotix-vp-statement',
    templateUrl: './iotix-vp-statement.component.html',
    styleUrls: ['./iotix-vp-statement.component.css'],
    standalone: false
})
export class IotixVpStatementComponent implements OnInit {

  @Input() title: string;

  @Input() icon: string = "pi-check";

  @Input() backgroundColor: string = "#f5f5f5";

  @Input() color: string = "#495057";

  @Input() fontWeight: string = "bold";

  @Input() padding: number = 10;

  @Input() bodyPadding: number = 20;

  @Input() openBtn: boolean = true;

  @Input() isOpen: boolean = true;

  @Input() error: string;

  /** Shown as amber "incomplete" marking when there is no `error`. */
  @Input() incomplete: boolean = false;

  /** Validation messages, shown as lines under the header. */
  @Input() messages: ViolationMessage[] = [];

  /** The statement's path in the program (`block[0].block[1]`), set as data-path. */
  @Input() path: string;

  @Output() onUp: EventEmitter<void> = new EventEmitter<void>();

  @Output() onDown: EventEmitter<void> = new EventEmitter<void>();

  @Output() onDelete: EventEmitter<void> = new EventEmitter<void>();

  constructor() { }

  ngOnInit(): void {
  }

  get tooltip(): string {
    if (this.error) {
      return this.error;
    }

    return this.messages?.length ? this.messages.map(message => message.text).join('\n') : '';
  }

  toggleAccordion() {
    if(this.openBtn) {
      this.isOpen = !this.isOpen;
    }
  }

  up(e) {
    this.onUp.emit();
    e.preventDefault();
    e.stopPropagation();
    return false;
  }

  down(e) {
    this.onDown.emit();
    e.preventDefault();
    e.stopPropagation();
    return false;
  }

  delete(e) {
    this.onDelete.emit();
    e.preventDefault();
    e.stopPropagation();
    return false;
  }

}
