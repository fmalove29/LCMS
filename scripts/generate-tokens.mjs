import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
export function flatten(source, prefix = '', result = {}) {
  for (const [key, value] of Object.entries(source)) {
    if (key.startsWith('$')) continue;
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(`Invalid group ${key}`);
    const name = prefix ? `${prefix}.${key}` : key;
    if ('$value' in value) result[name] = value;
    else flatten(value, name, result);
  }
  return result;
}

export function resolveTokens(source) {
  const tokens = flatten(source);
  const resolved = {};
  function visit(name, chain = []) {
    if (Object.hasOwn(resolved, name)) return resolved[name];
    if (chain.includes(name)) throw Error(`Token cycle: ${[...chain, name].join(' -> ')}`);
    const token = tokens[name];
    if (!token) throw Error(`Unresolved token: ${name}`);
    let value = token.$value;
    if (typeof value === 'string' && /^\{.+\}$/.test(value)) {
      const target = value.slice(1, -1);
      if (tokens[target]?.$type !== token.$type) throw Error(`Alias type mismatch: ${name}`);
      value = visit(target, [...chain, name]).value;
    }
    const valid = {
      color: () => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value),
      dimension: () => Number.isFinite(value) && value >= 0,
      number: () => Number.isFinite(value),
      fontWeight: () => Number.isInteger(value) && value >= 100 && value <= 900 && value % 100 === 0,
      string: () => typeof value === 'string',
    };
    if (!valid[token.$type]?.()) throw Error(`Invalid ${token.$type} token: ${name}`);
    return resolved[name] = { type: token.$type, value };
  }
  for (const name of Object.keys(tokens).sort()) visit(name);
  return Object.fromEntries(Object.entries(resolved).sort(([a], [b]) => a.localeCompare(b, 'en')));
}

export function render(source) {
  const tokens = resolveTokens(source);
  const warning = 'GENERATED from packages/design-tokens/tokens/foundations.json. DO NOT EDIT.';
  const dartName = name => name.replace(/\.([a-z])/g, (_, character) => character.toUpperCase());
  const dart = Object.entries(tokens).map(([name, { type, value }]) => {
    if (type === 'color') return `  static const ${dartName(name)} = Color(0xFF${value.slice(1).toUpperCase()});`;
    if (type === 'string') return `  static const ${dartName(name)} = ${JSON.stringify(value)};`;
    if (type === 'fontWeight') return `  static const ${dartName(name)} = FontWeight.w${value};`;
    return `  static const double ${dartName(name)} = ${value};`;
  }).join('\n');
  const css = Object.entries(tokens).map(([name, { type, value }]) =>
    `  --${name.replaceAll('.', '-').replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}: ${type === 'dimension' ? `${value / 16}rem` : value};`).join('\n');
  const kebab = value => value.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
  const semantic = {background:'background',foreground:'foreground',card:'surface','card-foreground':'foreground',popover:'surface','popover-foreground':'foreground',primary:'primary','primary-foreground':'onPrimary',secondary:'surfaceMuted','secondary-foreground':'foreground',muted:'surfaceMuted','muted-foreground':'mutedText',accent:'accentBackground','accent-foreground':'accentForeground',destructive:'danger','destructive-foreground':'onDanger',border:'border',input:'inputBorder',ring:'focus',sidebar:'surface','sidebar-foreground':'foreground','sidebar-primary':'primary','sidebar-primary-foreground':'onPrimary','sidebar-accent':'accentBackground','sidebar-accent-foreground':'accentForeground','sidebar-border':'border','sidebar-ring':'focus'};
  for (let i=1;i<=6;i++) semantic[`chart-${i}`] = `chart${i}`;
  for (const tone of ['success','warning','danger','information','neutral']) for(const role of ['Foreground','Background','Border','Hover','StrongForeground','MutedBackground']) semantic[`${tone}-${kebab(role).slice(1)}`] = tone+role;
  const themeBlock = mode => Object.entries(semantic).map(([name, target]) => `  --${name}: var(--theme-${mode}-${kebab(target)});`).join('\n');
  const themeCss = `/* ${warning} */\n@import './tokens.css';\n:root {\n${themeBlock('light')}\n  --radius: var(--radius-control);\n}\n.dark {\n${themeBlock('dark')}\n}\n@theme inline {\n${Object.keys(semantic).map(name => `  --color-${name}: var(--${name});`).join('\n')}\n  --font-sans: Inter, system-ui, sans-serif;\n  --radius-sm: var(--radius-small);\n  --radius-md: var(--radius-medium);\n  --radius-lg: var(--radius-control);\n  --radius-xl: var(--radius-card);\n}\n`;
  return {
    'packages/flutter-ui/lib/src/foundations/app_tokens.g.dart': `// ${warning}\n// dart format off\nimport 'package:flutter/material.dart';\n\nabstract final class AppTokens {\n${dart}\n}\n`,
    'packages/design-tokens/generated/tokens.css': `/* ${warning} */\n:root {\n${css}\n}\n`,
    'packages/design-tokens/generated/tokens.json': JSON.stringify(tokens, null, 2) + '\n',
    'packages/design-tokens/generated/theme.css': themeCss,
    'packages/design-tokens/generated/tokens.ts': `// ${warning}\nexport const designTokens = ${JSON.stringify(tokens, null, 2)} as const;\nexport type TokenName = keyof typeof designTokens;\n`,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const source = JSON.parse(await readFile(resolve(root, 'packages/design-tokens/tokens/foundations.json'), 'utf8'));
  for (const [file, content] of Object.entries(render(source))) {
    const output = resolve(root, file);
    if (process.argv.includes('--check')) {
      if (await readFile(output, 'utf8').catch(() => '') !== content) throw Error(`Token drift: ${file}`);
    } else {
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, content);
    }
  }
  console.log(process.argv.includes('--check') ? 'Generated tokens are current.' : 'Generated Dart, CSS, and resolved JSON tokens.');
}
