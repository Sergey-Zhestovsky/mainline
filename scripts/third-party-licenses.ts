import fs from 'node:fs';
import path from 'node:path';

import type { Plugin } from 'vite';

/** The fields of a package.json the notices read. */
interface IPackageJson {
  name: string;
  version: string;
  license?: string | { type?: string };
  /** The old form of `license`, still found in some packages. */
  licenses?: { type?: string }[];
  homepage?: string;
  repository?: string | { url?: string };
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

/** One package or asset the app ships, with its license. */
interface INotice {
  /** The name, with the version for a package. */
  title: string;
  /** The license's SPDX name, such as "MIT". */
  license: string;
  /** Where it comes from. Null when the package names no page. */
  url: string | null;
  /** The license text, or a line that says where to read it. */
  text: string;
}

export interface IThirdPartyLicensesOptions {
  /** The folder that holds the app's package.json. */
  root: string;
  /** The app's source code, named in the header. */
  sourceUrl: string;
  /** The URL path the file is served at, such as "/third-party-licenses.txt". */
  urlPath: string;
}

/** Bundled files that come from no package, so the package walk can't find them. */
const ASSET_NOTICES: INotice[] = [
  {
    title: 'Tatiana chess pieces, by sadsnake1',
    license: 'CC BY-NC-SA 4.0',
    url: 'https://github.com/lichess-org/lila/tree/master/public/piece/tatiana',
    text: 'Licensed under Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International.\nhttps://creativecommons.org/licenses/by-nc-sa/4.0/',
  },
];

/**
 * Packages that build tools copy into the output, though the app doesn't depend on them at
 * runtime. Each is the chain of packages that leads to it from the app, so it resolves to the
 * version the tool uses. They are listed alone, without their own dependencies.
 */
const BUILD_TOOL_PACKAGES: string[][] = [
  // Tailwind's base styles are in the CSS.
  ['tailwindcss'],
  // Vite's module preload helper is in the JS.
  ['vite'],
  // The service worker's runtime.
  ['vite-plugin-pwa', 'workbox-build', 'workbox-core'],
  ['vite-plugin-pwa', 'workbox-build', 'workbox-precaching'],
  ['vite-plugin-pwa', 'workbox-build', 'workbox-routing'],
  ['vite-plugin-pwa', 'workbox-build', 'workbox-strategies'],
];

const LICENSE_FILE = /^(licen[cs]e|copying)([.-]|$)/i;
const BUNDLED_LICENSES_HEADING = /^#+ Licenses of bundled dependencies/im;
const DIVIDER = '-'.repeat(72);

const readPackageJson = (dir: string): IPackageJson => {
  return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')) as IPackageJson;
};

/**
 * Finds the folder of a package the way Node does: in node_modules next to the importer, then in
 * each parent folder. Returns its real path, so pnpm's links lead to the package's own
 * dependencies. Returns null when the package isn't installed.
 */
const findPackageDir = (fromDir: string, name: string) => {
  for (let dir = fromDir; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'node_modules', name);
    if (fs.existsSync(path.join(candidate, 'package.json'))) return fs.realpathSync(candidate);
    if (path.dirname(dir) === dir) return null;
  }
};

/** Reads a package's license name from either form of the field. */
const readLicenseName = (pkg: IPackageJson) => {
  if (typeof pkg.license === 'string') return pkg.license;
  if (pkg.license?.type) return pkg.license.type;

  const types = pkg.licenses?.map((license) => license.type).filter(Boolean) ?? [];
  return types.length > 0 ? types.join(' OR ') : 'Unknown';
};

/** Reads a package's web page: its homepage, else its repository. */
const readPackageUrl = (pkg: IPackageJson) => {
  const repository = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
  const url = pkg.homepage ?? repository;
  return url ? url.replace(/^git\+/, '').replace(/\.git$/, '') : null;
};

/**
 * Reads the license file a package ships, or says it has none. Some build tools, such as Vite,
 * append the licenses of the code bundled into the tool itself. That code never reaches the app,
 * so the text stops at that section.
 */
const readLicenseText = (dir: string) => {
  const file = fs
    .readdirSync(dir)
    .sort()
    .find((name) => LICENSE_FILE.test(name));

  if (!file) return 'No license file in the package.';

  const text = fs.readFileSync(path.join(dir, file), 'utf8');
  return text.split(BUNDLED_LICENSES_HEADING)[0]!.trim();
};

/** Reads a package's notice from its folder. */
const readPackageNotice = (dir: string): INotice => {
  const pkg = readPackageJson(dir);

  return {
    title: `${pkg.name} ${pkg.version}`,
    license: readLicenseName(pkg),
    url: readPackageUrl(pkg),
    text: readLicenseText(dir),
  };
};

/** Follows a chain of packages from the app's folder, each found from the one before. */
const findBuildToolPackage = (root: string, chain: readonly string[]) => {
  let dir = root;

  for (const name of chain) {
    const next = findPackageDir(dir, name);
    if (!next) throw new Error(`Third-party licenses: ${chain.join(' > ')} isn't installed.`);
    dir = next;
  }

  return dir;
};

/**
 * Lists every package whose code ships: the app's runtime dependencies and theirs, down the whole
 * tree, plus the packages build tools copy into the output. Each version is listed once, sorted by
 * name. Throws when a dependency isn't installed; a missing optional one is skipped.
 */
const collectPackageNotices = (root: string): INotice[] => {
  const notices = new Map<string, INotice>();
  const queue: string[] = [root];
  let dir: string | undefined;

  while ((dir = queue.shift()) !== undefined) {
    const pkg = readPackageJson(dir);
    const required = Object.keys(pkg.dependencies ?? {});
    const optional = Object.keys(pkg.optionalDependencies ?? {});

    for (const name of [...required, ...optional]) {
      const depDir = findPackageDir(dir, name);

      if (!depDir) {
        if (optional.includes(name)) continue;
        throw new Error(`Third-party licenses: ${name}, needed by ${pkg.name}, isn't installed.`);
      }

      const notice = readPackageNotice(depDir);
      if (notices.has(notice.title)) continue;

      notices.set(notice.title, notice);
      queue.push(depDir);
    }
  }

  for (const chain of BUILD_TOOL_PACKAGES) {
    const notice = readPackageNotice(findBuildToolPackage(root, chain));
    notices.set(notice.title, notice);
  }

  return [...notices.values()].sort((a, b) => a.title.localeCompare(b.title));
};

/** Writes one notice as a section of the text file. */
const formatNotice = (notice: INotice) => {
  const lines = [DIVIDER, notice.title, `License: ${notice.license}`];
  if (notice.url) lines.push(notice.url);
  return [...lines, '', notice.text].join('\n');
};

/** Builds the whole text file: a header, then the packages, then the other assets. */
export const buildThirdPartyLicenses = ({ root, sourceUrl }: IThirdPartyLicensesOptions) => {
  const header = [
    'Mainline: third-party licenses',
    '',
    `Mainline is free software under the GNU GPL v3. Its source code: ${sourceUrl}`,
    'It includes the packages and assets below, each under its own license.',
  ].join('\n');
  const notices = [...collectPackageNotices(root), ...ASSET_NOTICES];

  // The byte order mark makes browsers read the file as UTF-8 even when the server's Content-Type
  // names no charset, so names and license texts with non-ASCII characters show correctly.
  return `\uFEFF${[header, ...notices.map(formatNotice)].join('\n\n')}\n`;
};

/**
 * Writes the third-party license notices into the build at `urlPath`, and serves the same text
 * there in development.
 */
export const thirdPartyLicenses = (options: IThirdPartyLicensesOptions): Plugin => {
  let devText: string | undefined;

  return {
    name: 'mainline:third-party-licenses',
    configureServer(server) {
      server.middlewares.use(options.urlPath, (_request, response) => {
        devText ??= buildThirdPartyLicenses(options);
        response.setHeader('Content-Type', 'text/plain; charset=utf-8');
        response.end(devText);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: options.urlPath.replace(/^\//, ''),
        source: buildThirdPartyLicenses(options),
      });
    },
  };
};
