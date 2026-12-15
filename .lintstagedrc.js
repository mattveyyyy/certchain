const path = require("node:path");

const yarn = "node .yarn/releases/yarn-4.18.1.cjs";

const lintPackage = workspace => files => {
  const relativePaths = files.map(file =>
    JSON.stringify(path.relative(path.join("packages", workspace), file).split(path.sep).join("/")),
  );
  return `${yarn} workspace @se-2/${workspace} eslint --fix ${relativePaths.join(" ")}`;
};

module.exports = {
  "packages/nextjs/**/*.{ts,tsx}": [lintPackage("nextjs"), () => `${yarn} next:check-types`],
  "packages/hardhat/**/*.{ts,tsx}": [lintPackage("hardhat")],
};
