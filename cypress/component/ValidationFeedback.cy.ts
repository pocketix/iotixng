import { IotixVpModule, IotixVpProgramComponent, IoTiXVPLanguage, IoTiXVPProgram } from "iotixng";
import { createOutputSpy } from "@cypress/angular";

// The editor validates the whole program with the validator copied from
// iotix-node (packages/iotixng/src/lib/util/validation) and shows every
// violation on the block at its path. The same validator gives the expected
// violations here.
import { validateProgram, ValidationViolation } from "../../packages/iotixng/src/lib/util/validation/ProgramValidator";
import type { Language } from "../../packages/iotixng/src/lib/util/validation/Language";
import { fixtures, language as languageJson } from "../../iotix-shared-tests/fixtures/evaluation";

const language = languageJson as unknown as IoTiXVPLanguage;

const settings = (manualSync = false) => ({
  menu: {
    enabled: true,
    enableToggleVisual: true,
    enableSaveVisual: true,
    enableUndo: true,
    enableRedo: true,
    enableSync: true,
    enableSaveText: true,
    enableToggleText: true,
    enableLang: true,
  },
  visualEditor: { enabled: true },
  textEditor: { enabled: true, style: {} },
  common: { manualSync },
});

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

function mountProgram(program: IoTiXVPProgram, lang: IoTiXVPLanguage = language, manualSync = false) {
  return cy.mount(IotixVpProgramComponent, {
    imports: [IotixVpModule],
    componentProperties: {
      program,
      language: lang,
      settings: settings(manualSync),
      onProgramChange: createOutputSpy("onProgramChange"),
    },
  });
}

/** The statement a violation is shown on: `….condition` and `….params[i]` belong to their statement. */
const statementPath = (path: string) => path.replace(/\.(condition|params\[\d+\])$/, "");

const isBlockPath = (path: string) => path === "block" || path.endsWith(".block");

const statement = (path: string) => `.accordion[data-path="${path}"]`;

function expectViolationShown(violation: ValidationViolation) {
  if (isBlockPath(violation.path)) {
    // An empty block: an amber line inside the block, next to its + button.
    cy.get(`.block-problem[data-path="${violation.path}"]`)
      .should("be.visible")
      .and("contain.text", violation.message)
      .and("have.class", violation.incomplete ? "incomplete" : "error");
    return;
  }

  const path = statementPath(violation.path);

  cy.get(`${statement(path)} > .accordion-problems > .accordion-problem`).should(($lines) => {
    const line = [...$lines].find((element) => element.textContent?.includes(violation.message));

    expect(line, `a message line "${violation.message}" on ${path}`).to.not.be.undefined;
    expect(Cypress.dom.isVisible(line!), "the message line is visible").to.be.true;
    expect(line!.classList.contains(violation.incomplete ? "incomplete" : "error"), "the message line's colour").to.be.true;
  });
}

function expectNoProblems() {
  cy.get(".accordion").should("exist");
  cy.get(".accordion-problem").should("not.exist");
  cy.get(".block-problem").should("not.exist");
  cy.get(".accordion-header.error, .accordion-header.incomplete").should("not.exist");
}

/** The language a fixture's cases are run with, if one overrides the fixture's (a device update). */
const caseLanguage = (fixture: (typeof fixtures)[string]): string | undefined =>
  fixture.cases.map((item) => (item as { language?: string }).language).find((name) => !!name);

describe("Validation feedback on the evaluation fixtures", () => {
  for (const [file, fixture] of Object.entries(fixtures)) {
    if (!file.startsWith("invalid/")) {
      it(`${file} shows no problems`, () => {
        mountProgram(copy(fixture.program) as IoTiXVPProgram);
        expectNoProblems();
      });
      continue;
    }

    const languageFile = caseLanguage(fixture);

    it(`${file} shows its violations on the blocks${languageFile ? ` (with ${languageFile})` : ""}`, () => {
      const run = (lang: IoTiXVPLanguage) => {
        const violations = validateProgram(fixture.program, lang as unknown as Language);

        mountProgram(copy(fixture.program) as IoTiXVPProgram, lang);

        if (file === "invalid/runaway-loop.json") {
          // Only fails at run time; nothing for an editor to flag.
          expect(violations).to.have.length(0);
          expectNoProblems();
          return;
        }

        // non-numeric-arithmetic is only invalid with typed variables, which
        // older versions of the fixtures' language.json do not have.
        const typed = (lang.variables as { type?: unknown }[]).some((variable) => !!variable.type);

        if (violations.length === 0 && file === "invalid/non-numeric-arithmetic.json" && !typed) {
          expectNoProblems();
          return;
        }

        expect(violations, "violations of the fixture").to.not.have.length(0);
        violations.forEach((violation) => {
          expectViolationShown(violation);

          if (!isBlockPath(violation.path)) {
            const header = `${statement(statementPath(violation.path))} > .accordion-header`;
            const own = violations.filter((other) => statementPath(other.path) === statementPath(violation.path));

            cy.get(header).should("have.class", own.some((other) => !other.incomplete) ? "error" : "incomplete");
          }
        });
      };

      if (languageFile) {
        cy.readFile(`iotix-shared-tests/fixtures/evaluation/${languageFile}`).then((lang) => run(lang as IoTiXVPLanguage));
      } else {
        run(language);
      }
    });
  }
});

describe("Validation feedback details", () => {
  const incompleteExpression = {
    block: [
      {
        name: "if",
        condition: "21.lvl_measurement_percentage_full >",
        block: [{ name: "22.1.setRelay1", params: ["close"] }],
      },
    ],
  };

  it("outlines a pasted malformed condition and shows its message without opening the dialog", () => {
    mountProgram(copy(incompleteExpression));

    cy.get(`${statement("block[0]")} > .accordion-problems`).should("contain.text", "Could not parse condition");
    cy.get(`${statement("block[0]")} input.input-field`).first().should("have.class", "field-error");
  });

  it("flags a malformed condition when the expression dialog opens, disables OK and keeps Add enabled", () => {
    mountProgram(copy(incompleteExpression));

    cy.get(`${statement("block[0]")} > .accordion-header .pi-ellipsis-h`).first().click();

    cy.get(".p-dialog .text-area").should("be.visible").and("have.class", "error");
    cy.get(".p-dialog .expression-problem").should("contain.text", "Could not parse condition");
    cy.contains(".p-dialog button", /^ok$/i).should("be.disabled");
    cy.contains(".p-dialog button", /^add$/i).should("not.be.disabled");

    // Completing the condition clears the problem.
    cy.get(".p-dialog .text-area").type(" 50", { delay: 0 });
    cy.get(".p-dialog .text-area").should("not.have.class", "error");
    cy.get(".p-dialog .expression-problem").should("not.exist");
    cy.contains(".p-dialog button", /^ok$/i).should("not.be.disabled");
  });

  it("does not collapse the block when its condition's … button is clicked", () => {
    mountProgram(copy(incompleteExpression));

    cy.get(`${statement("block[0]")} > .accordion-body`).should("have.class", "open");
    cy.get(`${statement("block[0]")} > .accordion-header .pi-ellipsis-h`).first().click();
    cy.get(".p-dialog .text-area").should("be.visible");
    cy.get(`${statement("block[0]")} > .accordion-body`).should("have.class", "open");
  });

  it("shows the JSON error under the text area and a banner over the visual view", () => {
    const program = { block: [{ name: "22.1.setRelay1", params: ["close"] }] };

    mountProgram(copy(program));

    cy.get(".text-editor .text-area").clear().type("[{", { delay: 0 });
    cy.get(".text-editor .text-error", { timeout: 3000 }).should("be.visible").and("contain.text", "JSON");
    cy.get(".visual-editor .text-error-banner").should("be.visible")
      .and("contain.text", "The text has a JSON error; the visual editor shows the last valid program.");
    // The visual view keeps the last valid program.
    cy.get(".visual-editor .accordion-title").should("contain.text", "LT22222.setRelay1");

    // Valid JSON that is not an array is an error too, and is not passed on.
    cy.get(".text-editor .text-area").clear().type("{}", { delay: 0, parseSpecialCharSequences: false });
    cy.get(".text-editor .text-error", { timeout: 3000 }).should("contain.text", "Expected a JSON array of statements");
    cy.get(".visual-editor .text-error-banner").should("be.visible");
    cy.get("@onProgramChange").should("not.have.been.called");

    cy.get(".text-editor .text-area").clear().type("[]", { delay: 0 });
    cy.get(".text-editor .text-error", { timeout: 3000 }).should("not.exist");
    cy.get(".visual-editor .text-error-banner").should("not.exist");
    cy.get("@onProgramChange").should("have.been.called");
  });

  it("renders statements a command contains, marked, and lets them be removed", () => {
    const program = {
      block: [
        { name: "22.1.setRelay1", params: ["close"], block: [{ name: "23.1.setValve", params: ["open"] }] },
      ],
    };

    mountProgram(copy(program));

    cy.get(`${statement("block[0]")} > .accordion-problems`).should("contain.text", "cannot contain statements");
    cy.get(`${statement("block[0]")} > .accordion-header`).should("have.class", "error");
    cy.get(".contained-statements").should("be.visible")
      .and("contain.text", "Contained statements (not allowed here)");
    cy.get(`.contained-statements ${statement("block[0].block[0]")} .accordion-title`).should("contain.text", "GardenValve.setValve");
    cy.get(".contained-statements .block > button").should("not.exist");

    cy.get(`${statement("block[0].block[0]")} > .accordion-header .accordion-header-right .pi-times`).click();
    cy.get(".contained-statements").should("not.exist");
    cy.get(".accordion-problem").should("not.exist");
    cy.get("@onProgramChange").should((stub: any) => {
      expect(stub.lastCall.args[0].block).to.deep.equal([{ name: "22.1.setRelay1", params: ["close"] }]);
    });
  });

  it("renders an unknown statement open, with its params and the reason", () => {
    const program = {
      block: [
        {
          name: "if",
          condition: "21.lvl_measurement_percentage_full > 50",
          block: [{ name: "22.9.selfDestruct", params: ["now"] }],
        },
      ],
    };

    mountProgram(copy(program));

    cy.get(`${statement("block[0].block[0]")} > .accordion-body`).should("have.class", "open");
    cy.get(`${statement("block[0].block[0]")} .unknown-param input`).should("have.value", "now");
    cy.get(`${statement("block[0].block[0]")} > .accordion-problems`).should("contain.text", "device 22 has no such command");
    cy.get(`${statement("block[0].block[0]")}`).should("have.attr", "title").and("contain", "device 22 has no such command");
  });

  it("labels structure params with name and type, and shows a surplus param as extra with a remove button", () => {
    const program = {
      block: [{ name: "22.1.setRelay1", params: ["close", "open"] }],
    };
    // As in newer versions of the fixtures' language.json: setRelay1 takes one typed param.
    const structureLanguage = copy(language) as any;
    structureLanguage.statements["22.1.setRelay1"].extensions = {
      params: { type: "structure", defs: [{ name: "state", type: "string" }] },
    };

    mountProgram(copy(program), structureLanguage);

    cy.get(`${statement("block[0]")} .param-label`).first().should("contain.text", "state").and("contain.text", "· string");
    cy.get(`${statement("block[0]")} .extra-param`).should("have.length", 1).within(() => {
      cy.get(".param-label").should("contain.text", "extra");
      cy.get("input.input-field").should("have.value", "open").and("have.class", "field-error");
    });
    cy.get(`${statement("block[0]")} > .accordion-problems`).should("contain.text", "takes 1 parameter(s) (state), got 2");

    cy.get(`${statement("block[0]")} .extra-param .remove-extra-param`).click();
    cy.get(`${statement("block[0]")} .extra-param`).should("not.exist");
    cy.get(".accordion-problem").should("not.exist");
    cy.get("@onProgramChange").should((stub: any) => {
      expect(stub.lastCall.args[0].block[0].params).to.deep.equal(["close"]);
    });
  });

  it("shows incomplete statements in amber, not with the red marker", () => {
    const program = {
      block: [{ name: "if", condition: "", block: [{ name: "22.1.setRelay1", params: ["close"] }] }],
    };

    mountProgram(copy(program));

    cy.get(`${statement("block[0]")} > .accordion-header`).should("have.class", "incomplete").and("not.have.class", "error");
    cy.get(`${statement("block[0]")} > .accordion-problems > .accordion-problem`)
      .should("have.class", "incomplete").and("contain.text", "needs a condition");
    cy.get(`${statement("block[0]")} input.input-field`).first().should("have.class", "field-incomplete");
    cy.get(".accordion-problem.error, .accordion-header.error").should("not.exist");
  });

  it("shows an empty block's message in amber next to its + button", () => {
    const program = { block: [{ name: "if", condition: "21.lvl_measurement_percentage_full > 50", block: [] }] };

    mountProgram(copy(program));

    cy.get(`${statement("block[0]")} .block-problem[data-path="block[0].block"]`)
      .should("be.visible").and("have.class", "incomplete").and("contain.text", "Empty block")
      .next("button").should("exist");
    cy.get(`${statement("block[0]")} > .accordion-header`).should("not.have.class", "error");
  });

  it("revalidates after an edit and after undo", () => {
    const program = { block: [{ name: "if", condition: "21.lvl_measurement_percentage_full > 50", block: [] }] };

    mountProgram(copy(program));

    cy.get('.block-problem[data-path="block[0].block"]').should("contain.text", "Empty block");
    cy.get(`${statement("block[0]")} > .accordion-header .accordion-header-right .pi-times`).click();
    // The program's own block is empty now.
    cy.get('.block-problem[data-path="block"]').should("contain.text", "Empty block");
    cy.get("button:has(.pi-undo)").click();
    cy.get('.block-problem[data-path="block[0].block"]').should("contain.text", "Empty block");
    cy.get('.block-problem[data-path="block"]').should("not.exist");
  });
});
