import { IoTiXVPLanguage } from '../../model/iotix-vp-language.model';
import { Language } from './Language';
import { checkCondition, ConditionProblem, validateProgram, ValidationViolation } from './ProgramValidator';

/**
 * The editor's language as the copied validator's Language. iotixng types
 * param defs with constructors (String, Number, ...), which the validator
 * reads by name, so the object is passed as is.
 */
const asValidatorLanguage = (language: IoTiXVPLanguage): Language => language as unknown as Language;

/** One violation as a block shows it: the message line and whether it is only "incomplete". */
export type ViolationMessage = {
  text: string;
  incomplete: boolean;
};

/**
 * The violations of one program, looked up by path. Statements compute their
 * own paths (`block[0]`, `block[0].block[1]`, ...) and ask for the violations
 * at that path, at its `.condition` and at its `.params[i]`; blocks ask for
 * the ones at their own path (`block`, `block[0].block`: empty blocks).
 */
export class ProgramViolations {

  private readonly byPath = new Map<string, ValidationViolation[]>();

  private readonly cache = new Map<string, ViolationMessage[]>();

  constructor(public readonly all: ValidationViolation[] = []) {
    all.forEach(violation => {
      const list = this.byPath.get(violation.path);

      if (list) {
        list.push(violation);
      } else {
        this.byPath.set(violation.path, [violation]);
      }
    });
  }

  at(path: string): ValidationViolation[] {
    return this.byPath.get(path) ?? [];
  }

  /**
   * The message lines of the statement at `path` (its own violations, its
   * condition's and its params'). Cached, so a template gets the same array
   * on every change detection run.
   */
  statementMessages(path: string, language: IoTiXVPLanguage | undefined): ViolationMessage[] {
    return this.cached(`statement:${path}`, () => violationMessages(this.ofStatement(path), language));
  }

  /** The message lines of the block at `path` (an empty block). */
  blockMessages(path: string, language: IoTiXVPLanguage | undefined): ViolationMessage[] {
    return this.cached(`block:${path}`, () => violationMessages(this.at(path), language));
  }

  /** 'error' if the statement at `path` has a violation that is not only incomplete, else 'incomplete' if it has any. */
  statementState(path: string): 'error' | 'incomplete' | undefined {
    return fieldState(this.ofStatement(path));
  }

  /** The marker state of the field (`….condition`, `….params[i]`) at `path`. */
  fieldState(path: string): 'error' | 'incomplete' | undefined {
    return fieldState(this.at(path));
  }

  /** The statement's messages on one line, for its `title` tooltip. */
  statementTooltip(path: string, language: IoTiXVPLanguage | undefined): string | undefined {
    const messages = this.statementMessages(path, language);

    return messages.length > 0 ? messages.map(message => message.text).join('\n') : undefined;
  }

  private cached(key: string, compute: () => ViolationMessage[]): ViolationMessage[] {
    let messages = this.cache.get(key);

    if (!messages) {
      messages = compute();
      this.cache.set(key, messages);
    }

    return messages;
  }

  /** The violations a statement at `path` shows: its own, its condition's and its params'. */
  ofStatement(path: string): ValidationViolation[] {
    const conditionPath = `${path}.condition`;
    const paramsPrefix = `${path}.params[`;

    return this.all.filter(violation =>
      violation.path === path || violation.path === conditionPath ||
      (violation.path.startsWith(paramsPrefix) && /^\d+\]$/.test(violation.path.slice(paramsPrefix.length))));
  }
}

export const NO_VIOLATIONS = new ProgramViolations();

export function validateEditorProgram(program: unknown, language: IoTiXVPLanguage | undefined): ProgramViolations {
  if (!language || !program) {
    return NO_VIOLATIONS;
  }

  return new ProgramViolations(validateProgram(program, asValidatorLanguage(language)));
}

export function checkEditorCondition(condition: string, language: IoTiXVPLanguage | undefined): ConditionProblem[] {
  return language ? checkCondition(condition, asValidatorLanguage(language)) : [];
}

/** "Label: message", the validator's message prefixed with the statement's label. */
export function violationMessages(violations: ValidationViolation[], language: IoTiXVPLanguage | undefined): ViolationMessage[] {
  return violations.map(violation => {
    const label = violation.statement === '_'
      ? undefined
      : (language?.statements?.[violation.statement]?.label ?? violation.statement);

    return {
      text: label ? `${label}: ${violation.message}` : violation.message,
      incomplete: violation.incomplete === true
    };
  });
}

/** The marker state of a field (condition or param): 'error', 'incomplete' or undefined. */
export function fieldState(violations: ValidationViolation[]): 'error' | 'incomplete' | undefined {
  if (violations.length === 0) {
    return undefined;
  }

  return violations.some(violation => !violation.incomplete) ? 'error' : 'incomplete';
}

/** The param type as a label shows it ("string", "number"), whether a string or a constructor. */
export function typeLabel(type: unknown): string {
  if (typeof type === 'function') {
    return type.name.toLowerCase();
  }

  return typeof type === 'string' ? type.toLowerCase() : '';
}
