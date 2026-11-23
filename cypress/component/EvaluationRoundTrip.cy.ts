import { IotixVpModule, IotixVpProgramComponent, IoTiXVPLanguage, IoTiXVPProgram } from "iotixng";
import { createOutputSpy } from "@cypress/angular";

// The evaluation fixtures iotix-node runs with their expected commands - see
// iotix-shared-tests/README.md. Loading each into the editor and saving it
// back must give the same program, so the editor's output is exactly what
// the interpreter's tests evaluate.
import { fixtures, language } from "../../iotix-shared-tests/fixtures/evaluation";
import * as selectorsModule from "../../iotix-shared-tests/scenarios/selectors";
import * as scenarios from "../../iotix-shared-tests/scenarios/sharedScenarios";

const sel = Object.assign({}, selectorsModule.common, selectorsModule.perRepo.angular);

const manualSyncSettings = {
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
  common: { manualSync: true },
};

describe("Evaluation fixtures round-trip through the editor unchanged", () => {
  for (const [file, fixture] of Object.entries(fixtures)) {
    it(file, () => {
      // A fresh copy per test: the editor edits the program it is given in place.
      const program: IoTiXVPProgram = JSON.parse(JSON.stringify(fixture.program));

      cy.mount(IotixVpProgramComponent, {
        imports: [IotixVpModule],
        componentProperties: {
          program,
          language: language as unknown as IoTiXVPLanguage,
          settings: manualSyncSettings,
          onProgramChange: createOutputSpy("onProgramChange"),
        },
      });

      scenarios.roundTripsProgramUnchanged(sel, fixture.program.block);
    });
  }
});
