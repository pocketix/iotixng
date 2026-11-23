// Code coverage of the editor library for `npm run test:coverage`. The
// component specs import the built library (dist/iotixng, see
// scripts/link-lib.js); with COVERAGE=1 its bundle is instrumented by istanbul
// with the bundle's source map, so `nyc report` maps the counters back to
// packages/iotixng/src. After each spec the counters are merged here.
import path from "path";
import fs from "fs";
import { createCoverageMap } from "istanbul-lib-coverage";

export const coverageEnabled = process.env.COVERAGE === "1";

const repositoryRoot = path.resolve(__dirname, "..");
const bundle = path.join(repositoryRoot, "dist/iotixng/fesm2022/iotixng.mjs");
const outputDirectory = path.join(repositoryRoot, ".nyc_output");

export function coverageWebpackConfig() {
  return {
    module: {
      rules: [
        {
          test: (file: string) => fs.existsSync(file) && fs.realpathSync(file) === bundle,
          enforce: "post" as const,
          use: {
            loader: "babel-loader",
            options: {
              babelrc: false,
              configFile: false,
              plugins: [["istanbul", {
                cwd: repositoryRoot,
                include: ["dist/iotixng/**"],
                inputSourceMap: JSON.parse(fs.readFileSync(`${bundle}.map`, "utf8")),
              }]],
            },
          },
        },
      ],
    },
  };
}

export function registerCoverageTasks(on: Cypress.PluginEvents) {
  const coverage = createCoverageMap({});

  on("task", {
    "coverage:merge"(spec: Record<string, unknown>) {
      coverage.merge(spec as never);
      return null;
    },
  });

  on("after:run", () => {
    fs.mkdirSync(outputDirectory, { recursive: true });
    fs.writeFileSync(path.join(outputDirectory, "out.json"), JSON.stringify(coverage.toJSON()));
  });
}
