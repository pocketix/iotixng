import "zone.js";
import { mount } from "@cypress/angular";

Cypress.Commands.add("mount", mount);

// npm run test:coverage: hand the spec's istanbul counters to the Node side
// (cypress/coverage.ts) once all its tests have run.
after(() => {
  cy.window({ log: false }).then((win) => {
    const coverage = (win as unknown as { __coverage__?: unknown }).__coverage__;

    if (coverage) {
      cy.task("coverage:merge", coverage, { log: false });
    }
  });
});

declare global {
  namespace Cypress {
    interface Chainable {
      mount: typeof mount;
    }
  }
}
