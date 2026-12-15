# **iotixng**
A block- and form-based visual programming editor for smart home automation built for Angular [Try it out](https://pocketix.github.io/iotixng/)!

## **Overview**
**iotixng** is part of the broader **IoTiX** project — a visual programming language (VPL) designed for automating IoT and smart home devices. It enables users to design automation flows through drag-and-drop blocks and configurable forms, making it approachable for non-programmers.

Originally developed in collaboration with [Logimic](https://www.logimic.com/cs/) for the project *Services for Water Management and Monitoring Systems in Retention Basins*, the editor continues under development by [Petr John](https://www.fit.vut.cz/person/ijohn/.en) and [Jiří Hynek](https://www.fit.vut.cz/person/hynek/.en) at [BUT FIT](https://www.fit.vut.cz/.en).
You can find more information about the project on the [Pocketix Organization on GitHub](https://github.com/pocketix).

## **Features**
✅ Visual programming language editor for smart home automation  
✅ Block-based and form-based UI for designing automation workflows  
✅ Drag-and-drop interface with condition/action configuration  
✅ Smart device integration and extensible architecture  
✅ Supports the v1 language version

## **Installation**
To get started with `iotixng`, you’ll need [Node.js](https://nodejs.org/en/) (v22.12+ or v24+ — required by Angular CLI 20 and Cypress 16) and [npm](https://www.npmjs.com/).

### Step 1: Clone the Repository

The `iotix-shared-tests` fixtures/scenarios used by the Cypress test suite are
a git submodule — clone with `--recurse-submodules`, or run
`git submodule update --init` afterwards if you already cloned without it.

```bash
git clone --recurse-submodules https://github.com/pocketix/iotixng.git  
cd iotixng
```

### Step 2: Install Dependencies
```bash
npm run install:all
```
### Step 3: Start the Development Server
```bash
npm run start:demo
```
This will start a local dev server. Open your browser to view the application.

## **Usage**
The app provides a visual editor for creating and managing automation rules. Users can:

- Drag and connect visual blocks to define automation logic
- Use form-based configuration to set parameters and actions
- Integrate supported smart home devices into workflows
- Save, test, and iterate on automation flows without writing code

### Writing parameters
The editor has no special statement for writing a device parameter. Declare a write as an ordinary `cmd` statement named `write`, with `structure` params `reference` and `value`:

```json
"write": {
  "name": "write",
  "component": "cmd",
  "label": "Write",
  "icon": "pi-pencil",
  "extensions": {
    "params": {
      "type": "structure",
      "defs": [
        { "name": "reference", "type": "string" },
        { "name": "value", "type": "string" }
      ]
    }
  }
}
```

The editor saves it as `{"name": "write", "params": ["<reference>", "<value>"]}`, which [iotix-node](https://github.com/pocketix/iotix-node) evaluates as a parameter write. The value is stored exactly as typed, as a string.

### Demo backend (optional)
The demo runs without a backend: the device groups and programs in its settings panel come from a bundled snapshot, and there is no Evaluate button. That is how the [public demo](https://pocketix.github.io/iotixng/) is built.

Set `API_BASE_URL` when building or starting the demo to load them from a backend instead and evaluate programs there:

```bash
API_BASE_URL=http://localhost:3000 npm run start:demo
```

The Docker image takes it as a build argument: `docker build --build-arg API_BASE_URL=/api .`, then `docker run -e API_URL=<backend URL> ...`. Its nginx forwards `/api` to that backend.

The [example backend](https://github.com/pocketix/iotix/tree/master/example-backend) in the iotix repository implements the API, evaluates programs with iotix-node, and documents the endpoints with examples.

### Analytics (optional)
The editor can send usage events to PostHog, only after the user agrees in a consent dialog. The demo turns this on when built or started with `ANALYTICS=1` (`ANALYTICS=1 npm run start:demo`, or `--build-arg ANALYTICS=1` for the Docker image). Without it, as in the public demo, nothing is tracked. A host embedding the editor turns it on with `analytics: { enabled: true }` in the editor's settings. Blockers often stop requests to PostHog's own domain; `analytics: { enabled: true, apiHost: "https://example.org/app/e7" }` sends the events to a path on the host's domain instead, which must forward `/static/` and `/array/` to `https://us-assets.i.posthog.com` and everything else to `https://us.i.posthog.com` (PostHog's reverse-proxy setup). The demo takes it as `POSTHOG_HOST` (`--build-arg POSTHOG_HOST=…`).

## **Tests**
Requires Google Chrome; the Cypress runs use it.

```bash
npm run test:component     # builds the library, runs the Cypress component tests
npm run typecheck:cypress  # type-checks the specs (after a build, which test:component does)
npm run test:e2e           # builds the library, starts the demo, runs the Cypress E2E tests
npm run test:coverage      # component tests with istanbul, then a coverage report of the library
```

Shared fixtures and scenarios come from [iotix-shared-tests](https://github.com/pocketix/iotix-shared-tests) and run in both editors. Its evaluation fixtures, programs with the commands [iotix-node](https://github.com/pocketix/iotix-node) must produce from them, invalid programs included, must load into the editor and save back unchanged (`cypress/component/EvaluationRoundTrip.cy.ts`).

## **Related Projects**
- 🔗 [vpl-for-things](https://github.com/pocketix/vpl-for-things) — WIP version of new editor built in Lit compatible with IoTiX v2 language
- 🔗 [iotix-react](https://github.com/pocketix/iotix-react) — React version of the editor
- 🔗 [IoTiX Node Interpreter](https://github.com/pocketix/iotix-node) — Executes automation scripts created with IoTiX tools
- 🔗 [Pocketix Node Core](https://github.com/pocketix/pocketix-node-core) — A simple environment for basic IoT management

## **Contributing**
We welcome contributions! To get involved:

1) Fork the repo and create a new branch for your feature/fix
2) Follow our code style (checked via ESLint in `.eslintrc.json`)
3) Test your changes to ensure everything works smoothly
4) Submit a pull request with a clear summary of your work

## **License**
This project is licensed under the MIT License.  
See the [LICENSE](LICENSE) file for full details.
